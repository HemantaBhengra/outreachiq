  import { emailQueue,failedEmailsQueue } from "../lib/queue";
  import { InvalidEmailDataError } from "../types/error";

  function validateEmailData(
    email: string,
    campaignId: string,
    subject: string,
    body: string,
  ) {
    if (!email || !campaignId || !subject || !body) {
      throw new InvalidEmailDataError("Invalid email data");
    }
  }
  emailQueue.process(async (job) => {
    try {
      const { email, campaignId, subject, body } = job.data;

  
      validateEmailData(email, campaignId, subject, body);

      await new Promise((resolve) => setTimeout(resolve, 1000));
      return { success: true, email, campaignId };
      
    } catch (error) {
      if (error instanceof InvalidEmailDataError) {
        console.error("Permanent validation error:", error.message);
      } else {
        console.error("Email processing error:", error);
      }
      throw error;
    }
  });

  emailQueue.on("completed", (job, result) => {
    console.log(`completed:job.id`, job.id, result);
  });

  emailQueue.on("failed", async(job, err) => {
    console.log("Failed job ID:", job?.id);
    console.log("Attempts made:", job?.attemptsMade);
    console.log("Error:", err?.message);

    if(job && job.opts.attempts !== undefined && job.attemptsMade >= job.opts.attempts){
      console.log("Final failure — recovery required");
      try {
      await failedEmailsQueue.add({
        originalJobId: job.id,
        email: job.data.email,
        subject: job.data.subject,
        body: job.data.body,
        campaignId: job.data.campaignId,
        error: err.message,
        failedAt: new Date().toISOString()
      })

      console.log("Job successfully added to DLQ");
    
      } catch (error) {
        console.log(error);
        console.log(`originalJobId : ${job.id}`)  
      }
    }
  });

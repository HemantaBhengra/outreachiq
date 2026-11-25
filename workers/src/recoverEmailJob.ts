import { emailQueue, failedEmailsQueue } from "./lib/queue";

async function recoverEmailJobs() {
  const jobs = await failedEmailsQueue.getJobs(["waiting"]);

  console.log(`Jobs found in DLQ: ${jobs.length}`);

  for (const item of jobs) {
    console.log(`originalJobId: ${item.data.originalJobId}`);
    try {
      await emailQueue.add(item.data);
      await item.remove();
    } catch (error) {
      console.log(error);
      console.log(item.data.originalJobId);
    }
  }
}

recoverEmailJobs().catch(console.error)

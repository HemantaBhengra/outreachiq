import Queue from "bull";
import { redis } from "./redis";
// import constom_error from "../types/error"

// Email job Queue 
export const emailQueue = new Queue("emails",{
    redis:{
        host:"172.23.32.1",
        port:6379,
    },
    settings:{
        backoffStrategies:{
            custom:(attemptsMade,err,job)=>{
                if(err.name == "InvalidEmailDataError"){
                    return -1
                }
                return 1000*2**(attemptsMade-1)
            }
        }
    }
})

// Campaing job queue
export const campaignQueue = new Queue("campaigns",{
    redis:{
        host:"172.23.32.1",
        port:6379,
    }
})

export const failedEmailsQueue = new Queue("failed-emails",{
    redis:{
        host:"172.23.32.1",
        port:6379,     
    }
})

export default {emailQueue,campaignQueue,failedEmailsQueue}
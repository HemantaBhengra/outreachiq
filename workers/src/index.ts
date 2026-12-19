import { registerGracefulShutdown } from "./lib/shutdown";
import "./workers/emailWorker";

registerGracefulShutdown();

console.log("Email worker started and listening for jobs...");

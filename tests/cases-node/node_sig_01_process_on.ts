// process.on / once / off install signal listeners: called on receiving a signal (the argument is the signal name); after removing the last one, the default is restored;
// a program with only signal listeners still exits on its own. The signal is sent to itself with the kill command.
import { spawn } from "node:child_process";

let ints = 0;
const onInt = (sig: string) => {
  ints++;
  console.log("got", sig, ints, process.listenerCount("SIGINT"));
};
process.on("SIGINT", onInt);
process.on("SIGINT", () => console.log("second listener"));
process.once("SIGTERM", (s: NodeJS.Signals) => console.log("term once", s, process.listenerCount("SIGTERM")));
process.on("SIGUSR1", () => console.log("usr1"));
const keep = setTimeout(() => console.log("not reached"), 60000);

function send(sig: string, next: () => void): void {
  spawn("kill", ["-" + sig, String(process.pid)]).on("close", () => setTimeout(next, 100));
}

send("INT", () =>
  send("TERM", () =>
    send("INT", () => {
      process.off("SIGINT", onInt);
      console.log("after off", process.listenerCount("SIGINT"));
      send("INT", () => {
        process.removeAllListeners("SIGINT");
        process.removeListener("SIGUSR1", () => {});
        send("USR1", () => {
          clearTimeout(keep);
          console.log("done", ints);
        });
      });
    }),
  ),
);

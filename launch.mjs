import { spawn } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const port = process.env.ORBIT_PORT || (process.env.MONGO_URL ? "4174" : "4173"),
  url = "http://127.0.0.1:" + port;
const open = () => {
  if (process.platform === "win32")
    spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
      detached: true,
      stdio: "ignore",
    }).unref();
};
const probe = net.createConnection(+port, "127.0.0.1");
const used = await new Promise((r) => {
  probe.on("connect", () => {
    probe.destroy();
    r(true);
  });
  probe.on("error", () => r(false));
});
if (used) {
  const res = await fetch(url, { signal: AbortSignal.timeout(2500) }).catch(
    () => null,
  );
  if (res && (await res.text()).includes("<title>Supernova")) {
    console.log("Supernova jest juz uruchomiony. " + url);
    open();
  } else {
    console.error(
      "Port " +
        port +
        " jest zajety. Zamknij program korzystajacy z tego portu.",
    );
    process.exitCode = 1;
  }
} else {
  const proc = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, PORT: port },
    stdio: ["inherit", "pipe", "inherit"],
  });
  proc.stdout.once("data", (data) => {
    console.log(data.toString());
    open();
  });
  proc.on("exit", (code) => {
    process.exitCode = code || 0;
  });
}

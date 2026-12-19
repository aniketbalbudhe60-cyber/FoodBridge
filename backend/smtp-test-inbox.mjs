// Loopback-only SMTP sink for smoke tests. No outbound delivery or disk storage.
import { createServer } from "node:net";
import { once } from "node:events";
import { createInterface } from "node:readline";
import assert from "node:assert/strict";

export async function startInbox() {
  const messages = [];
  let reject = false;
  const server = createServer(socket => {
    socket.write("220 localhost test inbox\r\n");
    let lines = null;
    createInterface({input: socket}).on("line", line => {
      if (lines) {
        if (line !== ".") return lines.push(line);
        messages.push(lines.join("\n"));
        lines = null;
      } else if (line === "DATA") {
        lines = [];
        return socket.write("354 Send message\r\n");
      } else if (line === "QUIT") {
        return socket.end("221 Goodbye\r\n");
      } else if (reject && line.startsWith("RCPT TO")) {
        return socket.write("550 Rejected for testing\r\n");
      }
      socket.write("250 OK\r\n");
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    port: server.address().port,
    reject(value) { reject = value; },
    code(response, email, subject) {
      assert.ok(response.devOtp == null, "SMTP mode exposed an OTP in the API response");
      const message = messages.at(-1);
      assert.ok(message?.includes("To: " + email) && message.includes("Subject: " + subject));
      const code = message.match(/code is (\d{6})\./)?.[1];
      assert.ok(code, "Missing code in SMTP message");
      return code;
    },
    close() { server.close(); }
  };
}

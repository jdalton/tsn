// Following pi's ai/src/api/anthropic-messages.ts: when a big SDK has no stub, only use its types (import type, value imports used only as types).
// Node loads this package (even import { type X } does); tsn doesn't execute the package's code, only checks and represents it by the package's type declarations.
import Client, { type ClientOptions } from "fake-sdk";
import type { ContentBlock, Message, MessageParam } from "fake-sdk/resources/messages.js";

let 客户端: Client | undefined;
const 选项: ClientOptions = { apiKey: "sk-test", maxRetries: 2 };

function 转成参数(文字: string[]): MessageParam[] {
  return 文字.map((t, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content: t }));
}

function 摘要(m: Message): string {
  const 片段: string[] = [];
  for (const b of m.content) {
    片段.push(描述(b));
  }
  return m.id + " " + 片段.join(" | ");
}

function 描述(b: ContentBlock): string {
  if (b.type === "text") return "文字:" + b.text;
  return "工具:" + b.name + "(" + b.id + ")";
}

const 回复: Message = {
  id: "msg_x",
  role: "assistant",
  content: [
    { type: "text", text: "好的" },
    { type: "tool_use", id: "tu_1", name: "read", input: { path: "a.ts" } },
  ],
};
console.log(摘要(回复));
console.log(JSON.stringify(转成参数(["你好", "在", "读文件"])));
console.log((选项.apiKey ?? "") + " " + (选项.maxRetries ?? 0) + " " + (选项.baseURL ?? "默认地址"));
console.log(客户端 === undefined ? "还没有客户端" : "有客户端");

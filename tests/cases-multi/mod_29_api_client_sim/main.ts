// Tests the mock API client: http returns fixed responses, client parses and wraps errors, and main prints results and failure categories.
import type { UserRecord } from "./types.ts";
import { ApiError, fetchUser, fetchUsers, pageOf, ping } from "./client.ts";
import { requestCount } from "./http.ts";

console.log("健康检查 " + ping());

const all: UserRecord[] = fetchUsers();
console.log("用户总数 " + all.length);
for (const user of all) {
  const state = user.active ? "在职" : "停用";
  console.log(
    "用户 " + user.id + " " + user.name + " " + user.role + " " + state,
  );
}

const firstPage = pageOf(all, 1, 3);
console.log(
  "分页 " + firstPage.page.page + " 每页 " + firstPage.page.size +
    " 总数 " + firstPage.page.total + " 本页 " + firstPage.users.length,
);
for (const user of firstPage.users) {
  console.log("  页内 " + user.id + " " + user.name);
}

const secondPage = pageOf(all, 2, 3);
console.log("第二页 " + secondPage.users.length + " 条");
for (const user of secondPage.users) {
  console.log("  页内 " + user.id + " " + user.name);
}

const emptyPage = pageOf(all, 3, 3);
console.log("第三页 " + emptyPage.users.length + " 条");

let ok = 0;
let notFound = 0;
let server = 0;
let bad = 0;
const ids = [1, 2, 9, 7, 0];

for (const id of ids) {
  try {
    const user = fetchUser(id);
    ok += 1;
    console.log("取到 " + user.id + " " + user.name + " " + user.role);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) {
        notFound += 1;
      } else if (error.status === 500) {
        server += 1;
      } else {
        bad += 1;
      }
      console.log("失败 " + error.status + " " + error.path + " " + error.message);
    } else {
      bad += 1;
      console.log("未知失败类型");
    }
  }
}

console.log("==== 调用统计 ====");
console.log("成功 " + ok + " 404 " + notFound + " 500 " + server + " 其它 " + bad);
console.log("请求次数 " + requestCount());
console.log("全部成功 " + (ok === ids.length));
console.log("分页覆盖 " + (firstPage.users.length + secondPage.users.length + emptyPage.users.length === all.length));

const inactive = all.filter((user: UserRecord) => !user.active);
console.log("停用用户 " + inactive.length + " 名");
for (const user of inactive) {
  console.log("  停用 " + user.id + " " + user.name);
}

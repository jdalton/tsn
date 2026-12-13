// Following pi's coding-agent's way of parsing git URLs: hostedGitInfo.fromUrl(address).
import hostedGitInfo from "hosted-git-info";

const 地址们 = [
  "https://github.com/earendil-works/pi.git",
  "git@github.com:npm/cli.git",
  "github:isaacs/minimatch#v10",
  "gitlab:group/project",
  "https://example.com/not/a/repo",
  "npm/hosted-git-info",
];
for (const a of 地址们) {
  const info = hostedGitInfo.fromUrl(a);
  if (!info) {
    console.log(a + " -> 不是托管仓库");
    continue;
  }
  console.log(a + " -> " + info.type + " " + info.user + "/" + info.project + " " + (info.committish ?? "-"));
}

// Tests optional chaining ?.: safely read values when multiple optional layers of data are missing and count the gaps.
interface Team {
  name: string;
  region: string;
}

interface Profile {
  email?: string;
  team?: Team;
}

interface User {
  id: number;
  name: string;
  profile?: Profile;
}

const users: User[] = [
  { id: 1, name: "ana", profile: { email: "ana@corp.io", team: { name: "api", region: "eu" } } },
  { id: 2, name: "bo", profile: { email: "bo@corp.io" } },
  { id: 3, name: "cy", profile: {} },
  { id: 4, name: "di" },
  { id: 5, name: "eli", profile: { team: { name: "data", region: "us" } } },
  { id: 6, name: "fin", profile: { email: "fin@edge.dev", team: { name: "edge", region: "ap" } } },
];

let withEmail = 0;
let withTeam = 0;
let noProfile = 0;
let emailChars = 0;
let regionText = "";
let labelText = "";
for (const user of users) {
  const email = user.profile?.email;
  const teamName = user.profile?.team?.name;
  const region = user.profile?.team?.region;
  if (email !== undefined) {
    withEmail++;
    emailChars += email.length;
    labelText = labelText.length === 0 ? email : labelText + "|" + email;
  } else {
    const missing = "no-email:" + user.name;
    labelText = labelText.length === 0 ? missing : labelText + "|" + missing;
  }
  if (teamName !== undefined) withTeam++;
  if (user.profile === undefined) noProfile++;
  if (region !== undefined) {
    regionText = regionText.length === 0 ? region : regionText + "," + region;
  }
}
const teamRate = withTeam / users.length;
console.log("users", users.length, "withEmail", withEmail, "withTeam", withTeam, "noProfile", noProfile);
console.log("emailChars", emailChars, "teamRate", teamRate);
console.log("regions", regionText, "labels", labelText);

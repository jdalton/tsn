// Tests destructuring defaults: a paged query with no page or page size uses the defaults.
interface PageQuery {
  page?: number;
  size?: number;
  sort?: string;
}

function windowOf(q: PageQuery): string {
  const { page = 1, size = 20, sort = "id" } = q;
  const start = (page - 1) * size;
  const end = start + size - 1;
  return "sort " + sort + " page " + page + " size " + size + " range " + start + "-" + end;
}

const queries: PageQuery[] = [
  {},
  { page: 2 },
  { size: 5 },
  { page: 3, size: 10 },
  { page: 4, size: 25, sort: "name" },
];

let totalSize = 0;
let firstRanges = 0;
for (const q of queries) {
  const { page = 1, size = 20 } = q;
  totalSize += size;
  if (page === 1) firstRanges++;
  console.log(windowOf(q));
}
console.log("queries " + queries.length + " totalSize " + totalSize + " first " + firstRanges);
console.log("defaultCheck " + (windowOf({}) === "sort id page 1 size 20 range 0-19"));
const partial: PageQuery = { page: 7 };
const { page: p = 1, size: s = 50 } = partial;
console.log("partial page " + p + " size " + s + " offset " + ((p - 1) * s));

// Tests building an endpoint URL: a query builder that adds conditions in a chain and finally produces a complete address.
class QueryBuilder {
  private url: URL;

  constructor(base: string, path: string) {
    this.url = new URL(path, base);
  }

  where(field: string, value: string): QueryBuilder {
    this.url.searchParams.append("filter[" + field + "]", value);
    return this;
  }

  sortBy(field: string, descending: boolean): QueryBuilder {
    this.url.searchParams.set("sort", (descending ? "-" : "") + field);
    return this;
  }

  page(n: number, size: number): QueryBuilder {
    this.url.searchParams.set("page", String(n));
    this.url.searchParams.set("size", String(size));
    return this;
  }

  fields(names: string[]): QueryBuilder {
    this.url.searchParams.set("fields", names.join(","));
    return this;
  }

  build(): string {
    return this.url.toString();
  }
}

const q1 = new QueryBuilder("https://api.example.com", "/v1/orders").where("status", "open").where("customer", "ACME & Co").sortBy("created", true).page(1, 25).build();
console.log(q1);

const q2 = new QueryBuilder("https://api.example.com/base/", "items").fields(["id", "name", "price"]).sortBy("price", false).sortBy("name", false).build();
console.log(q2);

const q3 = new QueryBuilder("https://api.example.com", "/v1/search").where("q", "价格 < 100").where("tag", "新品").page(3, 10).build();
console.log(q3);

// Parse the generated address back; all the conditions are there.
const back = new URL(q1);
console.log(back.searchParams.getAll("filter[status]").join(), back.searchParams.get("filter[customer]"), back.searchParams.get("sort"), back.searchParams.get("size"));
const back3 = new URL(q3);
console.log(back3.searchParams.get("filter[q]"), back3.searchParams.get("filter[tag]"), back3.searchParams.size);

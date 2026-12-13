// Tests an async memoization cache: the same id reuses the same promise; count hits, misses and real loads.
interface MemoProduct {
  id: number;
  name: string;
  price: number;
}

const cache = new Map<number, Promise<MemoProduct>>();
let hits = 0;
let misses = 0;
let loads = 0;

function fetchProduct(id: number, delay: number): Promise<MemoProduct> {
  return new Promise<MemoProduct>((resolve) => {
    loads++;
    setTimeout(() => {
      resolve({ id, name: "商品" + id, price: id * 10 + 5 });
    }, delay);
  });
}

function getProduct(id: number, delay: number): Promise<MemoProduct> {
  const cached = cache.get(id);
  if (cached !== undefined) {
    hits++;
    console.log("缓存命中", id);
    return cached;
  }
  misses++;
  console.log("缓存未命中", id, "发起加载");
  const promise = fetchProduct(id, delay);
  cache.set(id, promise);
  return promise;
}

async function mainMemoCache(): Promise<void> {
  const first = getProduct(1, 0);
  const second = getProduct(2, 1);
  const againFirst = getProduct(1, 2);
  const third = getProduct(3, 3);
  const againSecond = getProduct(2, 4);
  console.log("同 id 复用 promise 1", first === againFirst);
  console.log("同 id 复用 promise 2", second === againSecond);
  const products = await Promise.all([first, second, againFirst, third, againSecond]);
  let sum = 0;
  const names: string[] = [];
  for (const product of products) {
    sum += product.price;
    names.push(product.name + "/" + product.price);
  }
  const fourthA = getProduct(4, 0);
  const fourthB = getProduct(4, 1);
  console.log("并发复用 promise 4", fourthA === fourthB);
  const fourth = await fourthA;
  console.log("加载明细", names.join(","));
  console.log("新商品", fourth.name, "价格", fourth.price);
  console.log("命中", hits, "未命中", misses, "真实加载", loads, "缓存条数", cache.size);
  console.log("价格合计", sum + fourth.price, "平均价格", Math.floor((sum + fourth.price) / 4));
  console.log("命中加未命中等于请求数", hits + misses === 7);
}

mainMemoCache();

// Tests an async generator producing paged data: for await pulls page by page and accumulates the item count, amount and peak subtotal.
interface Row17 {
  id: number;
  amount: number;
}

interface Page17 {
  index: number;
  rows: Row17[];
}

function loadPage17(index: number, size: number): Promise<Page17> {
  return new Promise<Page17>((resolve) => {
    setTimeout(() => {
      const rows: Row17[] = [];
      const start = index * size;
      for (let i = 0; i < size; i++) {
        rows.push({ id: start + i + 1, amount: 40 + (start + i) * 15 });
      }
      resolve({ index, rows });
    }, 0);
  });
}

async function* pageSource17(pageCount: number): AsyncGenerator<Page17, void, void> {
  for (let i = 0; i < pageCount; i++) {
    const page = await loadPage17(i, 3);
    yield page;
  }
}

async function main17(): Promise<void> {
  let pages = 0;
  let rows = 0;
  let total = 0;
  let best = 0;
  let bestPage = -1;
  for await (const page of pageSource17(4)) {
    pages++;
    let pageSum = 0;
    for (const row of page.rows) {
      rows++;
      pageSum += row.amount;
    }
    total += pageSum;
    if (pageSum > best) {
      best = pageSum;
      bestPage = page.index;
    }
    console.log("第" + (page.index + 1) + "页", page.rows.length + "条", "小计", pageSum, "累计", total);
  }
  console.log("页数", pages, "条数", rows, "总额", total);
  console.log("单页最高", best, "来自第" + (bestPage + 1) + "页", "均值", Math.floor(total / rows));
}

main17();

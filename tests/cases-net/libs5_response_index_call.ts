// obj[k](): picks and calls a method by 'json' | 'text' | 'arrayBuffer' | 'blob' | 'formData' on the built-in Response (hono's request.ts).
export {}
type BodyK = { json: any; text: string; arrayBuffer: ArrayBuffer; blob: Blob; formData: FormData }
async function main() {
  const key = 'text' as keyof BodyK
  const p = Promise.resolve('x').then(() => new Response('hi')[key]())
  console.log(await p)
}
main()

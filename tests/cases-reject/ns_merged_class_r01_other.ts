// expect-error: error[TSN2061]: Beta.Messages is declared as class Messages via namespace merging; only assigning the class itself to it is supported
// `Beta.Messages` is declared (namespace merging) as the class Messages; assigning another class would make reads differ from the
// declaration, which codegen/nsclass.rs resolves statically, so it is reported.
class Messages {}
class Other extends Messages {}
export class Beta {}
Beta.Messages = Other;
export declare namespace Beta {
  export { Messages as Messages };
}
console.log(new Beta.Messages() instanceof Other);

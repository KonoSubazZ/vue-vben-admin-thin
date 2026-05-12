declare module 'json-bigint' {
  export default function JSONBigInt(options?: Record<string, any>): {
    parse(input: string): any;
  };
}

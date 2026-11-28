export interface ParsedAst {
  tree: unknown;
  language: string;
}

export interface ParserAdapter {
  parse(content: string, language: string): Promise<ParsedAst>;
}

export class TreeSitterParserAdapter implements ParserAdapter {
  async parse(content: string, language: string): Promise<ParsedAst> {
    return { tree: null, language };
  }
}

/**
 * The exact reference parse (dev only, Node): the generated ANTLR parser as it is, SLL first and, when that
 * fails, full LL with normal error reporting, both on one prediction cache built from the ATN. No snapshot,
 * no shortcuts. `npm run generate:parser-reference` creates ./generated first.
 */
import {
  BailErrorStrategy, BaseErrorListener, CharStream, CommonTokenStream, DefaultErrorStrategy, DFA, ParseCancellationException,
  ParserATNSimulator, PredictionContextCache, PredictionMode, type ParserRuleContext, type RecognitionException, type Recognizer,
} from "antlr4ng";
import { SysMLv2Lexer } from "./generated/SysMLv2Lexer.js";
import { SysMLv2Parser } from "./generated/SysMLv2Parser.js";

/** `line` is 1-based, `column` 0-based (antlr4ng convention). */
export interface SyntaxErrorInfo {
  line: number;
  column: number;
  message: string;
}

export interface ParseResult {
  tree: ParserRuleContext;
  tokens: CommonTokenStream;
  parser: SysMLv2Parser;
  errors: SyntaxErrorInfo[];
}

class Collector extends BaseErrorListener {
  constructor(private readonly out: SyntaxErrorInfo[]) {
    super();
  }
  override syntaxError(_r: Recognizer<any>, _t: unknown, line: number, column: number, message: string, _e: RecognitionException | null): void {
    this.out.push({ line, column, message });
  }
}

const sim = {
  dfas: SysMLv2Parser._ATN.decisionToState.map((ds, i) => new DFA(ds, i)),
  cache: new PredictionContextCache(),
};

function setUp(text: string, errors: SyntaxErrorInfo[]) {
  const listener = new Collector(errors);
  const lexer = new SysMLv2Lexer(CharStream.fromString(text));
  lexer.removeErrorListeners();
  lexer.addErrorListener(listener);
  const tokens = new CommonTokenStream(lexer);
  const parser = new SysMLv2Parser(tokens);
  parser.interpreter = new ParserATNSimulator(parser, SysMLv2Parser._ATN, sim.dfas, sim.cache);
  parser.removeErrorListeners();
  return { listener, tokens, parser };
}

/** Parse `text` with full error reporting and recovery (exact: SLL with bail, then full LL on failure). */
export function parse(text: string): ParseResult {
  const first: SyntaxErrorInfo[] = [];
  const a = setUp(text, first);
  a.parser.interpreter.predictionMode = PredictionMode.SLL;
  a.parser.errorHandler = new BailErrorStrategy();
  try {
    const tree = a.parser.rootNamespace();
    a.tokens.fill();
    if (first.length === 0) return { tree, tokens: a.tokens, parser: a.parser, errors: first };
  } catch (e) {
    if (!(e instanceof ParseCancellationException)) throw e;
  }
  const errors: SyntaxErrorInfo[] = [];
  const { listener, tokens, parser } = setUp(text, errors);
  parser.addErrorListener(listener);
  parser.errorHandler = new DefaultErrorStrategy();
  const tree = parser.rootNamespace();
  tokens.fill();
  return { tree, tokens, parser, errors };
}

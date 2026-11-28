import type { ParsedAst } from '../parser/parser-adapter.ts';
import type { SourceLocation } from '../static-analysis.types.ts';
import type Parser from 'web-tree-sitter';
import { LocationExtractor } from '../extractors/location-extractor.ts';

export type NormalizedNodeType =
  | 'program'
  | 'import'
  | 'export'
  | 'function'
  | 'class'
  | 'interface'
  | 'typeAlias'
  | 'enum'
  | 'variable'
  | 'method'
  | 'constructor'
  | 'property'
  | 'call'
  | 'other';

/**
 * Clean, decoupled in-memory representation of an AST node.
 * Eliminates reliance on raw Tree-sitter C-pointers and isolates extraction logic.
 */
export interface NormalizedNode {
  type: NormalizedNodeType;
  rawType: string;
  name?: string;
  text?: string;
  location: SourceLocation;
  modifiers?: string[];
  attributes?: Record<string, unknown>;
  children: NormalizedNode[];
}

/**
 * Normalizes raw Tree-sitter AST nodes into the engine's lightweight syntax representation.
 */
export class SyntaxNormalizer {
  normalize(ast: ParsedAst): NormalizedNode {
    return this.normalizeNode(ast.tree.rootNode);
  }

  private normalizeNode(node: Parser.SyntaxNode): NormalizedNode {
    const rawType = node.type;
    const type = this.mapNodeType(node);
    const location = this.extractLocation(node);
    const name = this.extractName(node);
    const modifiers = this.extractModifiers(node);
    const attributes = this.extractAttributes(node, type);

    const children: NormalizedNode[] = [];
    // For class_declaration and interface_declaration, unwrap the body children directly
    let nodesToIterate = node.namedChildren;
    if (node.type === 'class_declaration') {
      const bodyNode = node.childForFieldName('body');
      if (bodyNode) {
        nodesToIterate = bodyNode.namedChildren;
      }
    } else if (node.type === 'interface_declaration') {
      const bodyNode = node.childForFieldName('body');
      if (bodyNode) {
        nodesToIterate = bodyNode.namedChildren;
      }
    }

    for (const child of nodesToIterate) {
      // Filter out low-level syntax noise (comment, parenthesis, semicolon, etc.)
      if (this.shouldIncludeChild(child)) {
        children.push(this.normalizeNode(child));
      }
    }

    return {
      type,
      rawType,
      name,
      text: node.text,
      location,
      modifiers: modifiers.length > 0 ? modifiers : undefined,
      attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
      children
    };
  }

  private mapNodeType(node: Parser.SyntaxNode): NormalizedNodeType {
    switch (node.type) {
      case 'program':
        return 'program';
      case 'import_statement':
        return 'import';
      case 'export_statement':
        return 'export';
      case 'function_declaration':
      case 'arrow_function':
      case 'function_expression':
        return 'function';
      case 'class_declaration':
        return 'class';
      case 'interface_declaration':
        return 'interface';
      case 'type_alias_declaration':
        return 'typeAlias';
      case 'enum_declaration':
        return 'enum';
      case 'lexical_declaration':
      case 'variable_declaration':
      case 'variable_declarator':
        return 'variable';
      case 'method_definition': {
        const name = node.childForFieldName('name')?.text;
        return name === 'constructor' ? 'constructor' : 'method';
      }
      case 'field_definition':
      case 'public_field_definition':
      case 'property_definition':
        return 'property';
      case 'call_expression':
        return 'call';
      default:
        return 'other';
    }
  }

  private extractLocation(node: Parser.SyntaxNode): SourceLocation {
    return LocationExtractor.extractFromNode(node);
  }

  private extractName(node: Parser.SyntaxNode): string | undefined {
    const nameNode = node.childForFieldName('name');
    if (nameNode) {
      return nameNode.text;
    }

    // For variable_declarator, name is often an identifier
    if (node.type === 'variable_declarator') {
      const first = node.namedChildren[0];
      if (first && first.type === 'identifier') {
        return first.text;
      }
    }

    // For call_expression, callee name
    if (node.type === 'call_expression') {
      const fnNode = node.childForFieldName('function');
      return fnNode?.text;
    }

    return undefined;
  }

  private extractModifiers(node: Parser.SyntaxNode): string[] {
    const modifiers: string[] = [];

    // Check async
    for (const child of node.children) {
      if (child.type === 'async') modifiers.push('async');
      if (child.type === 'static') modifiers.push('static');
      if (child.type === 'export') modifiers.push('export');
      if (child.type === 'default') modifiers.push('default');
      if (child.type === 'accessibility_modifier') modifiers.push(child.text); // public, private, protected
      if (child.type === 'readonly') modifiers.push('readonly');
    }

    return modifiers;
  }

  private extractAttributes(node: Parser.SyntaxNode, type: NormalizedNodeType): Record<string, unknown> {
    const attrs: Record<string, unknown> = {};

    if (type === 'import') {
      const sourceNode = node.childForFieldName('source');
      if (sourceNode) {
        attrs.sourceModule = sourceNode.text.replace(/['"`]/g, '');
      }
      // Check for type-only imports: "import type { ... }"
      attrs.isTypeOnly = node.text.startsWith('import type');
    } else if (type === 'export') {
      attrs.isDefault = node.children.some((c) => c.type === 'default');
      const sourceNode = node.childForFieldName('source');
      if (sourceNode) {
        attrs.reExportSource = sourceNode.text.replace(/['"`]/g, '');
      }
    } else if (type === 'call') {
      const fnNode = node.childForFieldName('function');
      if (fnNode && fnNode.type === 'member_expression') {
        attrs.isMethodCall = true;
        const objectNode = fnNode.childForFieldName('object');
        const propNode = fnNode.childForFieldName('property');
        if (objectNode) attrs.receiver = objectNode.text;
        if (propNode) attrs.methodName = propNode.text;
      } else {
        attrs.isMethodCall = false;
      }

      const argsNode = node.childForFieldName('arguments');
      attrs.argumentCount = argsNode ? argsNode.namedChildCount : 0;
    } else if (type === 'function') {
      attrs.isAsync = node.children.some((c) => c.type === 'async');
      attrs.isGenerator = node.children.some((c) => c.type === '*');
    }

    return attrs;
  }

  private shouldIncludeChild(child: Parser.SyntaxNode): boolean {
    const skipTypes = new Set([
      'comment',
      ';',
      ',',
      '{',
      '}',
      '(',
      ')',
      '[',
      ']',
      ':',
      '='
    ]);
    return !skipTypes.has(child.type);
  }
}

/**
 * This is a type-safe filter expression builder for usage with Meilisearch.
 * Meilisearch uses string-based filters for querying, and this function helps to create
 * type safe filters using available filterable attributes from the index configurations.
 */

import type {
  Expression,
  FieldOperator,
  FieldSelector,
  FilterBuilder,
  FilterValue,
  FilterableAttrs,
  TableName,
  TopLevelExpression,
} from "./types";

// ====================================================================
// Helper functions
// ====================================================================

/**
 * Format filter values correctly for Meilisearch
 */
function formatValue(value: FilterValue): string {
  if (value === null) return "null";

  if (typeof value === "string") {
    // According to Meilisearch docs, only strings with whitespace need quoting
    // Quote if string has whitespace or is a reserved keyword
    if (
      /\s/.test(value) ||
      [
        "AND",
        "OR",
        "NOT",
        "IN",
        "TO",
        "EXISTS",
        "IS",
        "EMPTY",
        "NULL",
        "CONTAINS",
        "STARTS",
        "WITH",
      ].some((op) => value.toUpperCase() === op)
    ) {
      // Add quotes
      const hasDoubleQuotes = value.includes('"');
      const hasSingleQuotes = value.includes("'");

      if (!hasDoubleQuotes) {
        return `"${value}"`;
      }
      if (!hasSingleQuotes) {
        return `'${value}'`;
      }
      return `"${value.replace(/"/g, '\\"')}"`;
    }
    return value;
  }

  if (Array.isArray(value)) {
    return `[${value.map((v) => formatValue(v as FilterValue)).join(", ")}]`;
  }

  // For boolean and number values
  return String(value);
}

/**
 * Convert expressions to a filter string
 */
function expressionToString(expression: Expression): string {
  if (expression.type === "condition") {
    return expression.text;
  }

  if (expression.expressions.length === 0) {
    return "";
  }

  if (expression.expressions.length === 1 && expression.expressions[0]) {
    return expressionToString(expression.expressions[0]);
  }

  return `(${expression.expressions.map(expressionToString).join(` ${expression.operator} `)})`;
}

// ====================================================================
// Implementation
// ====================================================================

/**
 * Create a field selector with the given expressions
 */
function createFieldSelector<T extends TableName>(
  table: T,
  topLevelExpressions: TopLevelExpression[] = [],
  isNested = false,
  nestedType: "AND" | "OR" = "AND",
): FieldSelector<T> {
  // Helper to add a condition
  const addCondition = (text: string): FieldSelector<T> => {
    return createFieldSelector(
      table,
      [
        ...topLevelExpressions,
        {
          expression: { type: "condition", text },
          operator: "AND", // Default operator is AND
        },
      ],
      isNested,
      nestedType,
    );
  };

  return {
    where<F extends FilterableAttrs<T>>(field: F): FieldOperator<T, F> {
      return {
        equals(value) {
          return addCondition(`${field} = ${formatValue(value)}`);
        },
        notEquals(value) {
          return addCondition(`${field} != ${formatValue(value)}`);
        },
        greaterThan(value) {
          return addCondition(`${field} > ${formatValue(value)}`);
        },
        greaterThanOrEqual(value) {
          return addCondition(`${field} >= ${formatValue(value)}`);
        },
        lessThan(value) {
          return addCondition(`${field} < ${formatValue(value)}`);
        },
        lessThanOrEqual(value) {
          return addCondition(`${field} <= ${formatValue(value)}`);
        },
        between(start, end) {
          return addCondition(
            `${field} ${formatValue(start)} TO ${formatValue(end)}`,
          );
        },
        exists() {
          return addCondition(`${field} EXISTS`);
        },
        notExists() {
          return addCondition(`${field} NOT EXISTS`);
        },
        isEmpty() {
          return addCondition(`${field} IS EMPTY`);
        },
        isNotEmpty() {
          return addCondition(`${field} IS NOT EMPTY`);
        },
        isNull() {
          return addCondition(`${field} IS NULL`);
        },
        isNotNull() {
          return addCondition(`${field} IS NOT NULL`);
        },
        in(values) {
          return addCondition(`${field} IN ${formatValue(values)}`);
        },
        notIn(values) {
          return addCondition(`${field} NOT IN ${formatValue(values)}`);
        },
        contains(value) {
          return addCondition(`${field} CONTAINS ${formatValue(value)}`);
        },
        notContains(value) {
          return addCondition(`${field} NOT CONTAINS ${formatValue(value)}`);
        },
        startsWith(value) {
          return addCondition(`${field} STARTS WITH ${formatValue(value)}`);
        },
        notStartsWith(value) {
          return addCondition(`${field} NOT STARTS WITH ${formatValue(value)}`);
        },
      };
    },

    and(builder) {
      // Create a new empty field selector with nested flag set
      const nestedFilter = createFieldSelector(table, [], true, "AND");

      // Apply the builder function to get the inner expressions
      const resultFilter = builder(nestedFilter);
      const nestedExpressions = resultFilter._getExpressions();

      // Only proceed if we have nested expressions
      if (nestedExpressions.length === 0) {
        return createFieldSelector(
          table,
          topLevelExpressions,
          isNested,
          nestedType,
        );
      }

      // Create the nested expressions array
      const subExpressions: Expression[] = [];
      for (const expr of nestedExpressions) {
        subExpressions.push(expr.expression);
      }

      // Create a group expression with AND operator
      const groupExpr: Expression = {
        type: "group",
        operator: "AND",
        expressions: subExpressions,
      };

      // Add to our expressions list with AND operator
      return createFieldSelector(
        table,
        [...topLevelExpressions, { expression: groupExpr, operator: "AND" }],
        isNested,
        nestedType,
      );
    },

    or(builder) {
      // Special case for nested OR inside AND
      if (isNested && nestedType === "AND" && topLevelExpressions.length > 0) {
        // Create a copy of expressions
        const existingExpressions = [...topLevelExpressions];

        // Get inner expressions from the builder
        const resultFilter = builder(
          createFieldSelector(table, [], true, "OR"),
        );
        const nestedExpressions = resultFilter._getExpressions();

        if (nestedExpressions.length === 0) {
          return createFieldSelector(
            table,
            existingExpressions,
            isNested,
            nestedType,
          );
        }

        // Extract all expressions from existing and new
        const leftExpressions: Expression[] = existingExpressions.map(
          (e) => e.expression,
        );
        const rightExpressions: Expression[] = nestedExpressions.map(
          (e) => e.expression,
        );

        // Create single expressions or groups as needed
        let leftSide: Expression;
        if (leftExpressions.length === 1 && leftExpressions[0]) {
          leftSide = leftExpressions[0];
        } else {
          leftSide = {
            type: "group",
            operator: "AND",
            expressions: leftExpressions.filter(Boolean), // Filter out any undefined values
          };
        }

        let rightSide: Expression;
        if (rightExpressions.length === 1 && rightExpressions[0]) {
          rightSide = rightExpressions[0];
        } else {
          rightSide = {
            type: "group",
            operator: "AND",
            expressions: rightExpressions.filter(Boolean), // Filter out any undefined values
          };
        }

        // Create an OR group combining both sides
        const orGroup: Expression = {
          type: "group",
          operator: "OR",
          expressions: [leftSide, rightSide],
        };

        // Return this as a fresh expression list
        return createFieldSelector(
          table,
          [{ expression: orGroup, operator: "AND" }],
          isNested,
          nestedType,
        );
      }

      // Standard implementation for top-level or non-AND nested
      const resultFilter = builder(createFieldSelector(table, [], true, "OR"));
      const nestedExpressions = resultFilter._getExpressions();

      if (nestedExpressions.length === 0) {
        return createFieldSelector(
          table,
          topLevelExpressions,
          isNested,
          nestedType,
        );
      }

      // Create the nested expressions array
      const subExpressions: Expression[] = [];
      for (const expr of nestedExpressions) {
        if (expr?.expression) {
          subExpressions.push(expr.expression);
        }
      }

      // Create a group expression with AND operator
      const groupExpr: Expression = {
        type: "group",
        operator: "AND",
        expressions: subExpressions,
      };

      // Make a copy of the expressions list
      const newExpressions = [...topLevelExpressions];

      // Change the operator of the last expression to OR
      if (newExpressions.length > 0) {
        const lastIdx = newExpressions.length - 1;
        const lastExpr = newExpressions[lastIdx];

        if (lastExpr) {
          newExpressions[lastIdx] = {
            ...lastExpr,
            operator: "OR",
          };
        }
      }

      // Return with the new group added
      return createFieldSelector(
        table,
        [...newExpressions, { expression: groupExpr, operator: "AND" }],
        isNested,
        nestedType,
      );
    },

    build() {
      if (topLevelExpressions.length === 0) {
        return "";
      }

      if (topLevelExpressions.length === 1) {
        if (topLevelExpressions[0])
          return expressionToString(topLevelExpressions[0].expression);
      }

      if (!topLevelExpressions[0]) {
        return "";
      }

      // Build the expression string with operators
      let result = expressionToString(topLevelExpressions[0].expression);

      for (let i = 1; i < topLevelExpressions.length; i++) {
        const prevExpr = topLevelExpressions[i - 1];
        const currentExpr = topLevelExpressions[i];

        if (!prevExpr || !currentExpr) continue;

        const operator = prevExpr.operator;
        let exprStr = expressionToString(currentExpr.expression);

        // Wrap single conditions in parentheses when they're part of an OR operation
        // This is important for proper operator precedence in Meilisearch
        if (
          operator === "OR" &&
          currentExpr.expression.type === "condition" &&
          !exprStr.startsWith("(")
        ) {
          exprStr = `(${exprStr})`;
        }

        result += ` ${operator} ${exprStr}`;
      }

      return result;
    },

    // Properly implement _getExpressions to match the interface
    _getExpressions() {
      return topLevelExpressions;
    },
  };
}

/**
 * Create a new type-safe filter expression builder. `.build()` generates the final filter string.
 * @returns FilterBuilder
 * @example
 * const filter = filter()
 *     .for("users")
 *     .where("isArtist")
 *     .equals(true)
 *     .and((f) => f.where("name").contains("Poop"))
 *     .or((f) => f.where("isLabel").equals(true))
 *     .build();
 */
export function filter(): FilterBuilder {
  return {
    for<T extends TableName>(table: T): FieldSelector<T> {
      return createFieldSelector(table);
    },
  };
}

import { definePlugin } from "emdash";

/**
 * Interactive blocks that editors add to an article from the "/" menu.
 *
 * - Equation: TeX, drawn as math.
 * - Graph with sliders: a formula the reader can change.
 * - Question: choose an answer, check it, read why.
 * - Interactive page: a complete HTML page, run in a sandbox.
 *
 * `components.ts` draws them. Block types and field names are stored in
 * articles, so renaming one needs a content migration.
 */
export function createPlugin() {
  return definePlugin({
    id: "interactives",
    version: "1.0.0",
    displayName: "Interactives",
    description: "Equations, graphs, questions and interactive pages for articles.",
    admin: {
      portableTextBlocks: [
        {
          type: "equation",
          label: "Equation",
          description: "Math or chemistry on its own line",
          category: "Interactives",
          fields: [
            {
              type: "text_input",
              action_id: "tex",
              label: "Equation, in TeX",
              placeholder: "T = 2\\pi\\sqrt{\\frac{L}{g}}",
              multiline: true,
            },
            {
              type: "text_input",
              action_id: "caption",
              label: "Caption (optional)",
              placeholder: "The period of a small swing",
            },
          ],
        },
        {
          type: "interactiveGraph",
          label: "Graph with sliders",
          description: "A formula readers can change",
          category: "Interactives",
          fields: [
            { type: "text_input", action_id: "title", label: "Title" },
            {
              type: "text_input",
              action_id: "formula",
              label: "Formula, using x and your slider names",
              placeholder: "a * sin(b * x)",
            },
            {
              type: "repeater",
              action_id: "sliders",
              label: "Sliders",
              item_label: "slider",
              max_items: 4,
              fields: [
                {
                  type: "text_input",
                  action_id: "name",
                  label: "Name in the formula",
                  placeholder: "a",
                },
                {
                  type: "text_input",
                  action_id: "label",
                  label: "Label for readers",
                  placeholder: "Height of the wave",
                },
                { type: "number_input", action_id: "min", label: "Lowest" },
                { type: "number_input", action_id: "max", label: "Highest" },
                { type: "number_input", action_id: "start", label: "Start at" },
                {
                  type: "number_input",
                  action_id: "step",
                  label: "Step (optional)",
                },
              ],
            },
            {
              type: "text_input",
              action_id: "prompt",
              label: "Something to try",
              placeholder: "Which slider makes the waves closer together?",
              multiline: true,
            },
            {
              type: "text_input",
              action_id: "summary",
              label: "What the graph shows, for people who can't see it",
              multiline: true,
            },
            { type: "text_input", action_id: "xLabel", label: "Name of the x axis" },
            { type: "text_input", action_id: "yLabel", label: "Name of the y axis" },
            { type: "number_input", action_id: "xMin", label: "x from (default -10)" },
            { type: "number_input", action_id: "xMax", label: "x to (default 10)" },
            {
              type: "number_input",
              action_id: "yMin",
              label: "y from (empty: chosen for you)",
            },
            {
              type: "number_input",
              action_id: "yMax",
              label: "y to (empty: chosen for you)",
            },
          ],
        },
        {
          type: "interactiveQuestion",
          label: "Question",
          description: "Readers choose, check and see why",
          category: "Interactives",
          fields: [
            {
              type: "text_input",
              action_id: "question",
              label: "Question",
              multiline: true,
            },
            {
              type: "repeater",
              action_id: "options",
              label: "Answers",
              item_label: "answer",
              max_items: 8,
              fields: [
                { type: "text_input", action_id: "text", label: "Answer" },
                { type: "toggle", action_id: "correct", label: "This is correct" },
              ],
            },
            {
              type: "text_input",
              action_id: "explanation",
              label: "Explanation, shown after checking",
              multiline: true,
            },
          ],
        },
        {
          type: "interactivePage",
          label: "Interactive page (HTML)",
          description: "Paste a complete HTML page with its own scripts",
          icon: "code",
          category: "Interactives",
          fields: [
            { type: "text_input", action_id: "title", label: "Title" },
            {
              type: "text_input",
              action_id: "description",
              label: "What it does and how to use it",
              multiline: true,
            },
            {
              type: "text_input",
              action_id: "html",
              label: "HTML",
              placeholder: "<!DOCTYPE html>…",
              multiline: true,
            },
            {
              type: "number_input",
              action_id: "height",
              label: "Height in pixels (default 520)",
              min: 200,
              max: 1200,
            },
            {
              type: "toggle",
              action_id: "simulation",
              label: "It shows simulated readings (adds a SIMULATION label)",
            },
          ],
        },
      ],
    },
  });
}

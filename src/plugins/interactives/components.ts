import Equation from "./Equation.astro";
import Graph from "./Graph.astro";
import Page from "./Page.astro";
import Question from "./Question.astro";

/** EmDash draws each block type with the component of the same name here. */
export const blockComponents = {
  equation: Equation,
  interactiveGraph: Graph,
  interactiveQuestion: Question,
  interactivePage: Page,
};

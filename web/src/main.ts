import { mount } from "./ui/app";

const root = document.getElementById("app");
if (root) mount(root, { firstRunWalkthrough: true, requireTerms: true });

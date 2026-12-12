// Guardians of Arcana — bootstrap.
import { Game } from "./game.js";

const game = new Game(document.getElementById("view"));
game.start();
window.__arcana = game;

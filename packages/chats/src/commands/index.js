// Every command, in the order of the menu. To add one, make a file next to this one and list it here.
// docs/commands.md explains what a command can do.

import { help, links, projects } from './about.js';
import { exportChat, fresh, frozen } from './chat.js';
import code from './code.js';
import command, { own } from './command.js';
import joke from './joke.js';
import outfit from './outfit.js';
import postcard from './postcard.js';
import snow from './snow.js';
import toss from './toss.js';
import { melt, shake, snowman, storm, wardrobe } from './weather.js';

export const builtIn = [
  snowman, wardrobe, toss, storm, shake, melt,
  snow, code, postcard, outfit, command,
  projects, links,
  help, joke, frozen, exportChat, fresh,
];

/** The built-in commands and the ones someone made in this browser. */
export const allCommands = () => [...own(), ...builtIn];

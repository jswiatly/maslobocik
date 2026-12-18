import type {
  Interaction,
  SlashCommandOptionsOnlyBuilder,
} from "discord.js";

export type DSCommand = {
  data: SlashCommandOptionsOnlyBuilder; //TODO!: Check if this type is correct
  execute: (interaction: Interaction) => Promise<void>;
};

interface DSCommandRegistry {
  register(name: string, command: DSCommand): void;
  get(name: string): DSCommand | undefined;
  has(name: string): boolean;
  list(): DSCommand[];
}

class DSCommandRegistryImpl implements DSCommandRegistry {
  private commands = new Map<string, DSCommand>();

  register(name: string, validator: DSCommand) {
    this.commands.set(name, validator);
  }

  get(name: string) {
    return this.commands.get(name);
  }

  has(name: string) {
    return this.commands.has(name);
  }

  list() {
    return Array.from(this.commands.values());
  }
}

export const commandRegistry = new DSCommandRegistryImpl();

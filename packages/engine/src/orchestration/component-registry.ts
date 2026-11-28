export class ComponentRegistry {
  private components = new Map<string, unknown>();

  register<T>(name: string, instance: T): void {
    this.components.set(name, instance);
  }

  get<T>(name: string): T {
    const comp = this.components.get(name);
    if (!comp) {
      throw new Error(`Component not registered: ${name}`);
    }
    return comp as T;
  }

  has(name: string): boolean {
    return this.components.has(name);
  }
}

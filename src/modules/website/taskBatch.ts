/** 每个站点实例独立管理一个批次，重复点击和反向操作都直接忽略，不排队。 */
export class TaskBatch {
  #running = false;
  onChange?: (running: boolean) => void;

  /** 在初始化前同步占用批次，提前返回或抛错时也要恢复按钮和重试能力。 */
  async run<T>(operation: () => Promise<T>): Promise<T | false> {
    if (this.#running) {
      return false;
    }
    this.#running = true;
    try {
      this.onChange?.(true);
      return await operation();
    } finally {
      this.#running = false;
      this.onChange?.(false);
    }
  }
}

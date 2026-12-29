/*
 * @Author       : HCLonely
 * @Date         : 2021-11-04 14:02:28
 * @LastEditTime : 2026-09-28 17:38:06
 * @LastEditors  : HCLonely
 * @FilePath     : /auto-task/src/modules/website/Website.ts
 * @Description  : 网站类
 */

import type { WebsiteSocialPayload, WebsiteStoredTasksInput, WebsiteTask, socialInitialized, steamWebTasks } from './types';
import { globalOptions } from '../../scripts/globalOptions';
import { getTaskHistoryRevision } from '../../scripts/taskHistory';
import throwError from '../../scripts/tools/throwError';
import type Reddit from '../social/reddit';
import type Twitch from '../social/twitch';
import type Twitter from '../social/twitter';
import type Vk from '../social/vk';
import type Youtube from '../social/youtube';
import type Steam from '../social/steam';
import { createSteam, createReddit, createTwitch, createTwitter, createVk, createYoutube, createSteamGFF, createYoutubeGFF } from '../../scripts/social/clients';
import type { SocialTaskResult } from '../social/social/types';
import { visitLink } from '../../scripts/tools/tools';
import echoLog from '../../scripts/echoLog';
import __ from '../../scripts/tools/i18n';
import { debug } from '../../scripts/tools/debug';
import { TaskBatch } from './taskBatch';
import {
  getSocialPayloadEntry,
  getGFFPayloadEntry,
  isWebsiteTaskEnabled,
  normalizeStoredTasks,
  partitionTasksForExecution,
  selectTasksForAction,
  toSocialPayload,
  toGFFPayload,
  uniqueWebsiteTasks
} from './taskModel';

const socialPlatforms = {
  reddit: 'Reddit',
  twitch: 'Twitch',
  twitter: 'Twitter',
  vk: 'VK',
  youtube: 'YouTube'
};

type SocialPlatform = keyof typeof socialPlatforms;

const steamCommunityLinks = new Set<keyof steamWebTasks>([
  'groupLinks', 'officialGroupLinks', 'forumLinks', 'workshopLinks', 'workshopVoteLinks'
]);

/**
 * Website 类用于管理社交媒体任务的初始化和切换。
 *
 * @remarks
 * - `tasks`（`Array<WebsiteTask>`）：网站任务。
 *
 * - `giveawayId`（`string`）：抽奖 ID。
 *
 * - `socialInitialized`（`Object`）：各社交媒体的初始化状态。
 *
 * - `initialized`（`boolean`）：是否已初始化。
 *
 * - `social`（`Object`）：存储社交媒体实例。
 */

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
abstract class Website {
  abstract name: string;
  abstract buttons: Array<string>;
  readonly taskBatch = new TaskBatch();
  tasks: Array<WebsiteTask> = [];
  giveawayId!: string;
  // EventEmitter!: EventEmitter3
  protected socialInitialized: socialInitialized = {
    instagram: false,
    reddit: false,
    twitch: false,
    twitter: false,
    vk: false,
    youtube: false,
    steamStore: false,
    steamCommunity: false
  };
  protected initialized = false;
  protected resetSteamAreaAfterTasks = true;
  private socialOptions = '';
  private gffOptions = '';
  private gffClients: {
    steam?: ReturnType<typeof createSteamGFF>;
    youtube?: ReturnType<typeof createYoutubeGFF>;
  } = {};
  protected social: {
    // instagram?: Instagram
    reddit?: Reddit
    twitch?: Twitch
    twitter?: Twitter
    vk?: Vk
    youtube?: Youtube
    steam?: Steam
  } = {};

  // constructor(EventEmitter: EventEmitter3) {
  //   this.EventEmitter = EventEmitter;
  // }
  /**
   * 分类任务的抽象方法
   *
   * @remarks
   * 该方法用于根据传入的操作类型分类任务。
   * 子类需要实现该方法以处理具体的任务分类逻辑。
   *
   * @param action - 要执行的操作类型，'do' 表示执行任务，'undo' 表示撤销任务，'verify' 表示验证任务。
   * @returns 如果任务分类成功，则返回 true；否则返回 false。
   */
  abstract classifyTask(action: 'do' | 'undo' | 'verify'): Promise<boolean> | boolean;

  /**
   * 初始化方法
   *
   * @remarks
   * 该方法用于初始化相关设置或状态。
   * 子类需要实现该方法以处理具体的初始化逻辑。
   * 如果初始化成功，返回 true；如果需要跳过初始化，返回 'skip'；如果是异步操作，返回一个 Promise。
   *
   * @returns 如果初始化成功，则返回 true；如果跳过初始化，则返回 'skip'；如果是异步操作，则返回 Promise。
   */
  abstract init(): boolean | 'skip' | Promise<boolean | 'skip'>;

  /** 将客户端创建和授权检查的异常限制在本次初始化内。 */
  async #tryInit(name: string, initialize: () => Promise<boolean>): Promise<boolean> {
    try {
      if (await initialize()) {
        return true;
      }
    } catch (error) {
      debug('社交平台初始化异常', {
        name,
        error
      });
    }
    echoLog({}).skipped(__('skipFailedSocialInit', name));
    return false;
  }

  async #runGFF<T>(
    name: string, payload: T,
    getClient: () => { init(): Promise<boolean>; do(tasks: T): Promise<SocialTaskResult> }
  ): Promise<SocialTaskResult> {
    let client: ReturnType<typeof getClient> | undefined;
    const ready = await this.#tryInit(name, () => {
      client = getClient();
      return client.init();
    });
    return ready && client ? client.do(payload) : false;
  }

  /** 并行检查本批任务所需的平台，并缓存已通过的授权状态。 */
  protected async initSocial(payload: WebsiteSocialPayload): Promise<boolean> {
    // 切换历史记录开关时重新创建客户端，避免把关闭期间的内存任务补写到历史中。
    const options = JSON.stringify([
      globalOptions.doTask, globalOptions.undoTask, globalOptions.ASF,
      globalOptions.other.twitterVerifyId, globalOptions.other.youtubeVerifyChannel,
      getTaskHistoryRevision(), GM_getValue('whiteList', {})
    ]);
    if (this.socialOptions && this.socialOptions !== options) {
      for (const platform of ['steam', ...Object.keys(socialPlatforms) as SocialPlatform[]] as const) {
        this.social[platform]?.dispose();
        delete this.social[platform];
      }
      for (const key of Object.keys(this.socialInitialized) as Array<keyof typeof this.socialInitialized>) {
        this.socialInitialized[key] = false;
      }
    }
    this.socialOptions = options;

    const initPlatform = async <P extends SocialPlatform>(
      platform: P, create: () => NonNullable<Website['social'][P]>
    ): Promise<boolean> => {
      if (!payload[platform] || (this.socialInitialized[platform] === true && this.social[platform])) {
        return true;
      }
      const ready = await this.#tryInit(socialPlatforms[platform], () => {
        this.social[platform]?.dispose();
        const client = create();
        this.social[platform] = client;
        return client.init();
      });
      this.socialInitialized[platform] = ready;
      return ready;
    };
    const pending = [
      initPlatform('reddit', createReddit),
      initPlatform('twitch', createTwitch),
      initPlatform('twitter', createTwitter),
      initPlatform('vk', createVk),
      initPlatform('youtube', createYoutube)
    ];

    const steamLinks = Object.keys(payload.steam ?? {}) as Array<keyof steamWebTasks>;
    for (const area of ['store', 'community'] as const) {
      const key = area === 'store' ? 'steamStore' : 'steamCommunity';
      if (this.socialInitialized[key] !== true && steamLinks.some((linkType) => {
        return steamCommunityLinks.has(linkType) === (area === 'community');
      })) {
        pending.push(this.#tryInit(__(key), () => {
          const client = this.social.steam ||= createSteam();
          return client.init(area);
        }).then((ready) => {
          this.socialInitialized[key] = ready;
          return ready;
        }));
      }
    }
    return (await Promise.all(pending)).every(Boolean);
  }

  /**
   * 去重任务的保护方法
   *
   * @remarks
   * 该方法遍历传入的所有社交任务，针对每种社交媒体类型和任务类型进行去重处理。
   * 使用 `unique` 函数对每种任务类型的任务数组进行去重，并将结果存储在新的对象中。
   * 最后返回去重后的社交任务对象。
   *
   * @param allTasks - 网站任务。
   * @returns 返回去重后的网站任务。
   */
  protected uniqueTasks(allTasks: Array<WebsiteTask>): Array<WebsiteTask> {
    try {
      debug('开始去重任务');
      const result = uniqueWebsiteTasks(allTasks);
      debug('任务去重完成');
      return result;
    } catch (error) {
      debug('任务去重失败', {
        error
      });
      throwError(error as Error, 'Website.uniqueTasks');
      return allTasks;
    }
  }

  /** 保存本次可撤销的操作，保留以前执行过、如今被设置排除的记录。 */
  protected saveUndoHistory(key: string, candidates: WebsiteTask[]): void {
    if (getTaskHistoryRevision() === null) {
      return;
    }
    const enabled = (task: WebsiteTask) => {
      return isWebsiteTaskEnabled(task, 'do', this.name, globalOptions);
    };
    const previous = normalizeStoredTasks(GM_getValue<WebsiteStoredTasksInput>(key));
    const retained = previous.filter((task) => {
      return !enabled(task);
    });
    GM_setValue(key, {
      tasks: uniqueWebsiteTasks([...candidates.filter(enabled), ...retained]),
      time: Date.now()
    });
  }

  /**
   * 切换任务的异步方法
   *
   * @remarks
   * 该方法根据传入的操作类型切换任务状态。
   * 首先检查是否已初始化，如果未初始化则调用初始化方法。
   * 然后根据操作类型分类任务，并初始化社交媒体。
   * 遍历每种社交媒体类型，调用相应的切换方法。
   * 如果存在链接任务，则执行访问链接的操作。
   * 如果存在额外任务，则调用额外任务处理方法。
   * 最后，等待所有任务完成并记录成功信息。
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @param action - 要执行的操作类型，'do' 表示执行任务，'undo' 表示撤销任务。
   * @returns 如果任务切换成功，则返回 true；否则返回 false。
   */
  protected toggleTask(action: 'do' | 'undo'): Promise<boolean> {
    return this.taskBatch.run(() => {
      return this.#executeTasks(action);
    });
  }

  async #executeTasks(action: 'do' | 'undo'): Promise<boolean> {
    const pendingTasks: Array<Promise<{
      social: string;
      result: SocialTaskResult;
      tasks?: Array<WebsiteTask>;
      gff?: boolean;
    }>> = [];
    try {
      debug('开始切换任务状态', {
        action
      });
      if (!this.initialized && !(await this.init())) {
        debug('初始化失败');
        return false;
      }
      if (!(await this.classifyTask(action))) {
        debug('任务分类失败');
        return false;
      }

      const candidates = selectTasksForAction(this.tasks, action);
      const selectedTasks = candidates.filter((task) => {
        return isWebsiteTaskEnabled(task, action, this.name, globalOptions);
      });
      const skipped = candidates.length - selectedTasks.length;
      if (skipped > 0) {
        echoLog({}).skipped(__('skippedTaskSettings', String(skipped)));
        if (selectedTasks.length === 0) {
          return true;
        }
      }
      const groups = partitionTasksForExecution(selectedTasks, action);
      const normalTasks = groups.normalTasks;
      const gffPayload = toGFFPayload([...groups.steamGFFTasks, ...groups.youtubeGFFTasks]);
      const hasGFF = groups.steamGFFTasks.length > 0 || groups.youtubeGFFTasks.length > 0;
      const payload = toSocialPayload(normalTasks, (task) => {
        debug('发现未知任务，无法转换社交 payload', {
          social: task.social,
          type: task.type,
          link: task.link
        });
      });

      debug('初始化社交媒体');
      const allSocialReady = normalTasks.length === 0 || await this.initSocial(payload);
      const doTask = action === 'do';
      const targetDone = doTask;

      /**
       * 将社交平台执行结果应用到网站任务状态。
       *
       * @param socialTasks - 本次执行集合；不扩大到同平台其他执行通道。
       * @param result - 当前操作结果。
       */
      const applySocialResult = (socialTasks: Array<WebsiteTask>, result: SocialTaskResult, gff = false) => {
        if (typeof result === 'boolean') {
          if (result) {
            for (const task of socialTasks) {
              task.done = targetDone;
            }
          }
          return;
        }

        for (const task of socialTasks) {
          const entry = gff ? getGFFPayloadEntry(task) : getSocialPayloadEntry(task);
          if (!entry) {
            continue;
          }
          const taskResult = result.results[entry.type]?.[entry.value];
          if (taskResult) {
            task.done = targetDone;
          }
        }
      };

      /**
       * 将解析后的目标加入对应社交平台任务列表。
       *
       * @param social - 社交平台实例或名称。
       * @param promise - 等待完成的异步操作。
       */
      const pushSocialTask = (
        social: string,
        promise: Promise<SocialTaskResult>,
        tasks = normalTasks.filter((task) => {
          return task.social === social;
        }),
        gff = false
      ) => {
        pendingTasks.push(promise.then((result) => {
          return {
            social,
            result,
            tasks,
            gff
          };
        }));
      };

      if (groups.unsupportedTasks.length > 0) {
        for (const task of groups.unsupportedTasks) {
          debug('任务缺少支持的执行通道', {
            social: task.social,
            type: task.type,
            action
          });
          echoLog({}).warning(__('unSupporttedTaskType'));
        }
        pushSocialTask('unsupported', Promise.resolve(false), groups.unsupportedTasks);
      }
      if (hasGFF) {
        const options = JSON.stringify([globalOptions.doTask.steam, globalOptions.doTask.youtube]);
        if (this.gffOptions && this.gffOptions !== options) {
          this.gffClients.steam?.dispose();
          this.gffClients.youtube?.dispose();
          this.gffClients = {};
        }
        this.gffOptions = options;
        const {
          steam, youtube
        } = gffPayload;
        if (steam) {
          pushSocialTask('steam', this.#runGFF('Steam GFF', steam, () => {
            return this.gffClients.steam ||= createSteamGFF();
          }), groups.steamGFFTasks, true);
        }
        if (youtube) {
          pushSocialTask('youtube', this.#runGFF('YouTube GFF', youtube, () => {
            return this.gffClients.youtube ||= createYoutubeGFF();
          }), groups.youtubeGFFTasks, true);
        }
      }

      // 处理各个社交媒体的任务
      // if (this.socialInitialized.instagram === true && this.social.instagram) {
      //   debug('处理 Instagram 任务');
      //   pro.push(this.social.instagram.toggle({ doTask, ...tasks.instagram }));
      // }
      if (payload.reddit && this.socialInitialized.reddit === true && this.social.reddit) {
        debug('处理 Reddit 任务');
        pushSocialTask('reddit', this.social.reddit[doTask ? 'do' : 'undo']({
          ...payload.reddit
        }));
      }
      if (payload.twitch && this.socialInitialized.twitch === true && this.social.twitch) {
        debug('处理 Twitch 任务');
        pushSocialTask('twitch', this.social.twitch[doTask ? 'do' : 'undo']({
          ...payload.twitch
        }));
      }
      if (payload.twitter && this.socialInitialized.twitter === true && this.social.twitter) {
        debug('处理 Twitter 任务');
        pushSocialTask('twitter', this.social.twitter[doTask ? 'do' : 'undo']({
          ...payload.twitter
        }));
      }
      if (payload.vk && this.socialInitialized.vk === true && this.social.vk) {
        debug('处理 VK 任务');
        pushSocialTask('vk', this.social.vk[doTask ? 'do' : 'undo']({
          ...payload.vk
        }));
      }
      if (payload.youtube && this.socialInitialized.youtube === true && this.social.youtube) {
        debug('处理 YouTube 任务');
        pushSocialTask('youtube', this.social.youtube[doTask ? 'do' : 'undo']({
          ...payload.youtube
        }));
      }
      if (payload.steam && this.social.steam) {
        const steamPayload: steamWebTasks = {};
        for (const type of Object.keys(payload.steam) as Array<keyof steamWebTasks>) {
          const key = steamCommunityLinks.has(type) ? 'steamCommunity' : 'steamStore';
          if (this.socialInitialized[key] === true) {
            steamPayload[type] = payload.steam[type];
          }
        }
        if (Object.keys(steamPayload).length > 0) {
          const steamTasks = normalTasks.filter((task) => {
            const entry = task.social === 'steam' && getSocialPayloadEntry(task);
            return entry && Object.hasOwn(steamPayload, entry.type);
          });
          debug('处理 Steam 任务');
          pushSocialTask('steam', this.social.steam[doTask ? 'do' : 'undo']({
            ...steamPayload,
            resetAreaAfterTasks: this.resetSteamAreaAfterTasks
          }), steamTasks);
        }
      }

      // 处理链接任务
      if (payload.links && doTask) {
        debug('处理链接任务', {
          linksCount: payload.links.length
        });
        for (const link of payload.links) {
          pendingTasks.push(visitLink(link).then((result) => {
            return {
              social: 'links',
              result: {
                success: result !== false,
                results: {
                  visit: {
                    [link]: result !== false
                  }
                }
              }
            };
          }));
        }
      }

      // 处理额外任务
      if (doTask && payload.extra && this.extraDoTask) {
        const hasExtra = Object.values(payload.extra).reduce((total, arr) => {
          return [...total, ...arr];
        }).length > 0;
        if (hasExtra) {
          debug('处理额外任务');
          pendingTasks.push(this.extraDoTask(payload.extra).then((result) => {
            return {
              social: 'extra',
              result
            };
          }));
        }
      }

      debug('等待所有任务完成');
      // 某个平台抛错时也要等其余平台结束，防止下一批与仍在执行的请求重叠。
      const results = await Promise.allSettled(pendingTasks);
      let success = allSocialReady;
      let firstError: Error | undefined;
      for (const entry of results) {
        if (entry.status === 'rejected') {
          success = false;
          firstError ??= entry.reason instanceof Error ? entry.reason : new Error(String(entry.reason));
          continue;
        }
        const {
          social, result, tasks, gff
        } = entry.value;
        if (!(typeof result === 'boolean' ? result : result.success)) {
          success = false;
        }
        if (social === 'links') {
          if (typeof result !== 'boolean') {
            for (const task of normalTasks.filter((selectedTask) => {
              return selectedTask.social === 'links';
            })) {
              if (result.results.visit?.[task.link]) {
                task.done = targetDone;
              }
            }
          }
          continue;
        }
        if (social === 'extra') {
          if (typeof result === 'boolean') {
            if (result) {
              for (const task of normalTasks.filter((selectedTask) => {
                return selectedTask.social === 'extra';
              })) {
                task.done = targetDone;
              }
            }
          } else {
            for (const task of normalTasks.filter((selectedTask) => {
              return selectedTask.social === 'extra';
            })) {
              if (result.results[task.type]?.[task.link]) {
                task.done = targetDone;
              }
            }
          }
          continue;
        }
        applySocialResult(tasks || [], result, gff);
      }

      if (!success) {
        debug('任务执行失败', {
          results
        });
        if (firstError) {
          throwError(firstError, 'Website.toggleTask');
        }
        return false;
      }
      debug('所有任务完成');
      echoLog({}).success(__('allTasksComplete'));
      return true;
    } catch (error) {
      // 后续平台在创建请求时同步抛错，也要等已经发出的请求结束再释放批次。
      await Promise.allSettled(pendingTasks);
      debug('切换任务失败', {
        error
      });
      throwError(error as Error, 'Website.toggleTask');
      return false;
    }
  }

  /**
   * 执行任务的异步方法
   *
   * @remarks
   * 该方法调用 `toggleTask` 方法以执行任务。
   * 如果在执行过程中发生错误，则记录错误信息并返回 false。
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @returns 如果任务成功执行，则返回 true；否则返回 false。
   */
  async doTask(): Promise<boolean> {
    try {
      debug('开始执行任务');
      const result = await this.toggleTask('do');
      debug('任务执行完成', {
        success: result
      });
      return result;
    } catch (error) {
      debug('执行任务失败', {
        error
      });
      throwError(error as Error, 'Website.doTask');
      return false;
    }
  }

  /**
   * 撤销任务的异步方法
   *
   * @remarks
   * 该方法调用 `toggleTask` 方法以撤销任务。
   * 如果在撤销过程中发生错误，则记录错误信息并返回 false。
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @returns 如果任务成功撤销，则返回 true；否则返回 false。
   */
  async undoTask(): Promise<boolean> {
    try {
      debug('开始撤销任务');
      const result = await this.toggleTask('undo');
      debug('任务撤销完成', {
        success: result
      });
      return result;
    } catch (error) {
      debug('撤销任务失败', {
        error
      });
      throwError(error as Error, 'Website.undoTask');
      return false;
    }
  }
}


// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
interface Website {
  /**
   * 执行网站特有的附加任务。
   *
   * @param tasks - 待处理的任务集合。
   * @returns Promise，完成后返回操作结果；成功或无需重复处理时为 true，失败时为 false。
   */
  extraDoTask?(tasks: Record<string, Array<WebsiteTask>>): Promise<boolean>;
}

export default Website;

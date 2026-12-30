/*
 * @Author       : HCLonely
 * @Date         : 2021-11-14 17:22:20
 * @LastEditTime : 2026-09-28 17:35:44
 * @LastEditors  : HCLonely
 * @FilePath     : /auto-task/src/modules/website/OpiumPulses.ts
 * @Description  : OpiumPulses 网站任务处理（https://www.opiumpulses.com/giveaways）
 */

import throwError from '../../scripts/tools/throwError';
import echoLog from '../../scripts/echoLog';
import __ from '../../scripts/tools/i18n';
import httpRequest from '../../scripts/tools/httpRequest';
import { globalOptions } from '../../scripts/globalOptions';
import { debug } from '../../scripts/tools/debug';
import { TaskBatch } from './taskBatch';

/**
 * 检查当前用户信息。
 *
 * @param params - 操作参数集合。
 */
declare function checkUser(params:string): void
interface options {
  maxPoint: string
}
const defaultOptions = {
  maxPoint: '99999999'
};

/**
 * OpiumPulses 类用于处理与 Opium Pulses 网站相关的任务和操作。
 *
 * @remarks
 * - `name`（`string`）：类的名称，默认为 'OpiumPulses'。
 *
 * - `options`（`object`）：配置选项，包含默认选项和从 GM_getValue 获取的选项。
 *
 * - `maxPoints`（`number`）：用户可用的最大积分，默认为 99999999。
 *
 * - `myPoints`（`number`）：当前用户的积分，初始值为 0。
 *
 * - `buttons`（`Array<string>`）：可用的任务按钮名称数组，包括 'doFreeTask' 和 'doPointTask'。
 */
class OpiumPulses {
  readonly taskBatch = new TaskBatch();
  name = 'OpiumPulses';
  options = {
    ...defaultOptions,
    ...GM_getValue<options>('OpiumPulsesOptions')
  };
  maxPoints = 99999999;
  myPoints = 0;
  buttons: Array<string> = [
    'doFreeTask',
    'doPointTask'
  ];

  /**
   * 检查当前域名是否为 Opium Pulses 网站的静态方法
   *
   * @remarks
   * 该方法通过比较当前窗口的域名来判断是否为 Opium Pulses 网站。
   * 如果域名匹配，则返回 true；否则返回 false。
   *
   * @returns 如果当前域名为 'www.opiumpulses.com'，则返回 true；否则返回 false。
   */
  static test(): boolean {
    const { host } = window.location;
    const isMatch = host === 'www.opiumpulses.com';
    debug('检查网站匹配', {
      host,
      isMatch
    });
    return isMatch;
  }

  /**
   * 抽奖后续操作的异步方法
   *
   * @remarks
   * 该方法首先检查用户是否已登录，如果未登录，则记录警告信息。
   * 然后将最大积分解析为整数并赋值给 `maxPoints` 属性。
   *
   * @returns 无返回值。
   */
  async after(): Promise<void> {
    try {
      debug('开始执行后续操作');
      if (!this.#checkLogin()) {
        debug('检查登录失败');
        echoLog({}).warning(__('checkLoginFailed'));
      }
      debug('解析最大积分', {
        maxPoint: this.options.maxPoint
      });
      this.maxPoints = parseInt(this.options.maxPoint, 10);
    } catch (error) {
      debug('后续操作失败', {
        error
      });
      throwError(error as Error, 'OpiumPulses.after');
    }
  }

  /**
   * 执行免费任务的异步方法
   *
   * @remarks
   * 该方法调用私有方法 `#toggleTask` 来执行免费任务。
   * 如果在执行过程中发生错误，则记录错误信息。
   *
   * @returns 无返回值。
   */
  async doFreeTask(): Promise<void> {
    try {
      debug('开始执行免费任务');
      await this.taskBatch.run(() => {
        return this.#toggleTask('FREE');
      });
    } catch (error) {
      debug('执行免费任务失败', {
        error
      });
      throwError(error as Error, 'OpiumPulses.doFreeTask');
    }
  }

  /**
   * 执行积分任务的异步方法
   *
   * @remarks
   * 该方法首先从页面中提取当前用户的积分，并将其解析为整数。
   * 然后调用私有方法 `#toggleTask` 来执行积分任务。
   * 如果在过程中发生错误，则记录错误信息。
   *
   * @returns 无返回值。
   */
  async doPointTask(): Promise<void> {
    try {
      debug('开始执行积分任务');
      await this.taskBatch.run(() => {
        const pointsText = $('.page-header__nav-func-user-nav-items.points-items').text();
        const pointsMatch = pointsText.match(/[\d]+/gim)?.[0] || '0';
        this.myPoints = parseInt(pointsMatch, 10);
        debug('获取当前积分', {
          pointsText,
          pointsMatch,
          myPoints: this.myPoints
        });
        return this.#toggleTask('points');
      });
    } catch (error) {
      debug('执行积分任务失败', {
        error
      });
      throwError(error as Error, 'OpiumPulses.doPointTask');
    }
  }

  /**
   * 切换任务的私有异步方法
   *
   * @remarks
   * 该方法按以下步骤处理抽奖任务：
   * 1. 查找未参与的抽奖项目
   * 2. 对于每个抽奖项目：
   *    - 提取所需积分和项目名称
   *    - 对于积分任务：
   *      * 检查用户积分是否足够，不足则跳过
   *      * 验证所需积分是否有效，无效则跳过
   *      * 检查是否超过最大积分限制，超过则跳过
   *    - 记录加入抽奖的状态
   *    - 处理用户验证（如果需要）
   *    - 验证抽奖链接是否有效
   *    - 发送加入抽奖请求
   *    - 处理请求响应：
   *      * 验证请求是否成功
   *      * 检查用户是否有资格参与
   *      * 确认是否成功加入抽奖
   *    - 如果成功加入积分抽奖，更新用户积分
   * 3. 完成后显示结束标记
   *
   * @param type - 要执行的任务类型，'FREE' 表示免费任务，'points' 表示积分任务。
   * @returns 无返回值。
   */
  async #toggleTask(type: 'FREE' | 'points'): Promise<void> {
    let logStatus: ReturnType<typeof echoLog> | undefined;
    try {
      debug('开始切换任务', {
        type
      });
      const items = $(`.giveaways-page-item:contains('${type}'):not(:contains('ENTERED'))`);
      debug('找到未参与的抽奖项目', {
        count: items.length
      });

      for (const item of items) {
        logStatus = undefined;
        const pointsText = $(item).find('.giveaways-page-item-header-points')
          .text();
        const needPoints = parseInt(pointsText.match(/[\d]+/gim)?.[0] || '999999', 10);
        const name = $(item).find('.giveaways-page-item-footer-name')
          .text()
          .trim();
        debug('处理抽奖项目', {
          name,
          needPoints
        });

        if (type === 'points') {
          if (needPoints > this.myPoints) {
            debug('积分不足', {
              needPoints,
              myPoints: this.myPoints
            });
            echoLog({}).warning(`${__('noPoints')}: ${name}`);
            continue;
          }
          if (!needPoints) {
            debug('获取所需积分失败');
            echoLog({}).warning(`${__('getNeedPointsFailed')}: ${name}`);
            continue;
          }
          if (needPoints > this.maxPoints) {
            debug('超过最大积分限制', {
              needPoints,
              maxPoints: this.maxPoints
            });
            continue;
          }
        }

        logStatus = echoLog({
          text: `${__('joiningLottery')}<a href="${$(item).find('a.giveaways-page-item-img-btn-more')
            .attr('href')}" target="_blank">${name}</a>...`
        });

        const aElement = $(item).find('a.giveaways-page-item-img-btn-enter:contains(\'enter\')');
        if (aElement?.attr('onclick')?.includes('checkUser')) {
          const giveawayId = aElement.attr('onclick')?.match(/[\d]+/)?.[0];
          if (giveawayId) {
            debug('执行用户检查', {
              giveawayId
            });
            checkUser(giveawayId);
          }
        }

        if (!aElement.attr('href')) {
          debug('无效的链接');
          logStatus.error('Error: No "href".');
          continue;
        }

        debug('发送加入请求', {
          url: aElement.attr('href')
        });
        const {
          result, statusText, status, data
        } = await httpRequest({
          url: aElement.attr('href') as string,
          method: 'GET'
        });

        if (result !== 'Success') {
          debug('请求失败', {
            result,
            statusText,
            status
          });
          logStatus.error(`${result}:${statusText}(${status})`);
          continue;
        }

        debug('发送最终请求', {
          url: data?.finalUrl
        });
        const {
          result: result0, statusText: statusText0, status: status0, data: data0
        } = await httpRequest({
          url: data?.finalUrl as string,
          method: 'GET'
        });

        if (!data0?.responseText) {
          debug('响应无效', {
            result: result0,
            statusText: statusText0,
            status: status0
          });
          logStatus.error(`${result0}:${statusText0}(${status0})`);
          continue;
        }

        if (/You're not eligible to enter/gim.test(data0.responseText)) {
          debug('用户不符合参与条件');
          logStatus.error('You\'re not eligible to enter');
          continue;
        }

        if (!/You've entered this giveaway/gim.test(data0.responseText)) {
          debug('加入抽奖失败', {
            result: result0,
            statusText: statusText0,
            status: status0
          });
          logStatus.error(`${result0}:${statusText0}(${status0})`);
          continue;
        }

        debug('加入抽奖成功');
        logStatus.success();
        if (type === 'points') {
          const points = data0.responseText.match(/Points:[\s]*?([\d]+)/)?.[1];
          if (points) {
            debug('更新用户积分', {
              points
            });
            this.myPoints = parseInt(points, 10);
          }
        }
      }
      debug('任务处理完成');
      echoLog({
        showStatus: false,
        text: '-----END-----'
      });
    } catch (error) {
      logStatus?.error();
      debug('切换任务失败', {
        error
      });
      throwError(error as Error, 'OpiumPulses.toggleTask');
    }
  }

  /**
   * 初始化方法
   *
   * @remarks
   * 该方法用于初始化相关设置或状态。
   * 当前实现仅返回 true，表示初始化过程已完成。
   *
   * @returns 总是返回 true，表示初始化成功。
   */
  init(): boolean {
    debug('初始化完成');
    return true;
  }

  /**
   * 分类任务的方法
   *
   * @remarks
   * 该方法用于分类任务，当前实现仅返回 true，表示任务分类过程已完成。
   *
   * @returns 如果任务分类成功，则返回 true；否则返回 false。
   */
  classifyTask(): boolean {
    debug('任务分类完成');
    return true;
  }

  /**
   * 检查用户是否已登录的私有方法
   *
   * @remarks
   * 该方法检查全局选项中是否启用了登录检查功能。
   * 如果启用且页面中存在登录链接，则重定向用户到登录页面。
   * 如果没有找到登录链接，则返回 true，表示用户已登录或不需要登录。
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @returns 如果用户已登录，则返回 true；否则返回 false。
   */
  #checkLogin(): boolean {
    try {
      debug('检查登录状态');
      if (!globalOptions.other.checkLogin) {
        debug('跳过登录检查');
        return true;
      }
      if ($('a[href*="/site/login"]').length > 1) {
        debug('未登录，重定向到登录页面');
        window.open('/site/login', '_self');
      }
      debug('登录检查完成');
      return true;
    } catch (error) {
      debug('检查登录失败', {
        error
      });
      throwError(error as Error, 'OpiumPulses.checkLogin');
      return false;
    }
  }
}

export default OpiumPulses;

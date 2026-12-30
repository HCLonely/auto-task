/*
 * @Author       : HCLonely
 * @Date         : 2021-12-21 10:01:05
 * @LastEditTime : 2026-09-28 17:38:06
 * @LastEditors  : HCLonely
 * @FilePath     : /auto-task/src/modules/website/SweepWidget.ts
 * @Description  : SweepWidget 网站任务处理（https://sweepwidget.com/）
 */

import throwError from '../../scripts/tools/throwError';
import echoLog from '../../scripts/echoLog';
import __ from '../../scripts/tools/i18n';
import Website from './Website';
import { delay, waitForPage } from '../../scripts/tools/tools';
import { debug } from '../../scripts/tools/debug';

interface options {
  username: string
  email: string
}
const defaultOptions: options = {
  username: '',
  email: ''
};

/**
 * SweepWidget 类用于处理 SweepWidget 网站的抽奖任务。
 *
 * @remarks
 * - `name`（`string`）：SweepWidget 的名称。
 *
 * - `options`（`object`）：SweepWidget 的配置选项，包含默认选项和用户自定义选项。
 *
 * - `buttons`（`Array<string>`）：SweepWidget 支持的按钮列表。
 */
class SweepWidget extends Website {
  name = 'SweepWidget';
  options = {
    ...defaultOptions,
    ...GM_getValue<options>('SweepWidgetOptions')
  };
  buttons: Array<string> = [
    'doTask'
  ];

  /**
   * 检查当前URL是否为 SweepWidget 网站的静态方法
   *
   * @remarks
   * 该方法使用正则表达式检查当前窗口的URL是否符合 SweepWidget 的格式。
   * 格式为：以 "http://" 或 "https://" 开头，后跟 "sweepwidget.com/view/" 和一个数字ID。
   *
   * @returns 如果当前URL匹配 SweepWidget 的格式，则返回 true；否则返回 false。
   */
  static test(): boolean {
    const { host } = window.location;
    const isMatch = /^sweepwidget\.com$/.test(host);
    debug('检查网站匹配', {
      host,
      isMatch
    });
    return /^https?:\/\/sweepwidget\.com\/view\/[\d]+/.test(window.location.href);
  }

  /**
   * 抽奖后续操作的异步方法
   *
   * @remarks
   * 该方法首先检查用户是否已登录，如果未登录，则记录警告信息。
   * 如果在检查过程中发生错误，则记录错误信息。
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
    } catch (error) {
      debug('后续操作失败', {
        error
      });
      throwError(error as Error, 'SweepWidget.after');
    }
  }

  /**
   * 初始化方法
   *
   * @remarks
   * 该方法尝试初始化抽奖功能。
   * 首先记录初始化状态。如果用户未登录，则记录警告信息并返回 false。
   * 然后调用私有方法获取抽奖ID，如果获取失败，则返回 false。
   * 如果成功获取抽奖ID，则将 `initialized` 属性设置为 true，并记录成功信息。
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @returns 如果初始化成功，则返回 true；否则返回 false。
   */
  init(): boolean {
    const logStatus = echoLog({
      text: __('initing')
    });
    try {
      debug('开始初始化');
      if (!this.#checkLogin()) {
        debug('需要登录');
        logStatus.warning(__('needLogin'));
        return false;
      }
      if (!this.#getGiveawayId()) {
        debug('获取抽奖ID失败');
        logStatus.error(__('getFailed', 'GiveawayId'));
        return false;
      }
      this.initialized = true;
      debug('初始化完成');
      logStatus.success();
      return true;
    } catch (error) {
      logStatus.error();
      debug('初始化失败', {
        error
      });
      throwError(error as Error, 'SweepWidget.init');
      return false;
    }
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
   * 执行任务的异步方法
   *
   * @remarks
   * 该方法按以下步骤执行任务：
   * 1. 登录检查和处理：
   *    - 如果未显示奖励界面，执行登录流程
   *    - 检查并填写用户名和邮箱字段
   *    - 点击登录按钮（如果可见）
   *    - 等待进入状态确认，失败则提前返回
   * 2. 任务处理流程：
   *    - 获取所有任务列表
   *    - 对每个未完成的任务：
   *      * 跳过已完成的任务（提前返回）
   *      * 处理任务链接和点击事件
   *      * 填写测试文本
   *      * 处理验证按钮状态
   *      * 等待任务完成确认
   *      * 添加随机延迟
   * 3. 完成处理：
   *    - 记录成功状态
   *    - 返回执行结果
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @returns 如果任务成功执行，则返回 true；否则返回 false。
   */
  doTask(): Promise<boolean> {
    return this.taskBatch.run(() => {
      return this.#doTask();
    });
  }

  async #doTask(): Promise<boolean> {
    const logStatus = echoLog({
      text: __('SweepWidgetNotice')
    });
    try {
      debug('开始执行任务');
      if ($('#unlock_rewards_main_wrapper').length === 0) {
        debug('未显示奖励界面，尝试登录');
        if ($('input[name="sw__login_name"]:visible').length > 0) {
          debug('填写用户名', {
            username: this.options.username
          });
          $('input[name="sw__login_name"]').val(this.options.username);
        }
        if ($('input[name="sw__login_email"]:visible').length > 0) {
          debug('填写邮箱', {
            email: this.options.email
          });
          $('input[name="sw__login_email"]').val(this.options.email);
        }
        if ($('#sw_login_button:visible').length > 0) {
          debug('点击登录按钮');
          $('#sw_login_button')[0].click();
        }
        const isEntered = await waitForPage(() => {
          return $('#unlock_rewards_main_wrapper').length > 0;
        });
        if (!isEntered) {
          debug('等待进入抽奖超时');
          logStatus.error(__('moduleReason_GFF_TIMEOUT'));
          return false;
        }
      }

      const tasks = $('#sw_inner_entry_methods_l2_wrapper>div.sw_entry');
      debug('找到任务列表', {
        count: tasks.length
      });

      for (const task of tasks) {
        const $task = $(task);
        if ($task.find('i.fa-check:visible').length > 0) {
          debug('跳过已完成的任务');
          continue;
        }

        const title = $task.find('.sw_text_inner');
        const aElement = $task.find('a.sw_link');
        const link = aElement.attr('href');
        if (!link) {
          debug('跳过无效链接的任务');
          continue;
        }

        debug('处理任务', {
          title: title.text(),
          link
        });
        title[0].click();
        aElement.attr('href', '#a').attr('target', '_self');
        aElement[0]?.click();
        await delay(300);
        aElement.attr('href', link).attr('target', '_blank');

        debug('填写测试文本');
        $task.find('input[type="text"]').val('test');
        const verifyBtn = $task.find('input.sw_verify');

        if (verifyBtn.prop('disabled') === true) {
          debug('验证按钮被禁用，尝试重新激活');
          title[0].click();
          await delay(300);
          title[0].click();
          await delay(300);
        }

        debug('点击验证按钮');
        $task.find('input.sw_verify').removeAttr('disabled')[0]?.click();
        const isCompleted = await waitForPage(() => {
          return $task.find('i.fa-check:visible').length > 0 || $task.find('.sw_entry_input:visible').length === 0;
        });
        if (!isCompleted) {
          debug('等待任务验证超时');
          logStatus.error(__('moduleReason_GFF_TIMEOUT'));
          return false;
        }
        const randomDelay = parseInt(`${(Math.random() * (3000 - 1000 + 1)) + 1000}`, 10);
        debug('等待随机延迟', {
          delay: randomDelay
        });
        await delay(randomDelay);
      }

      debug('所有任务执行完成');
      logStatus.success();
      return true;
    } catch (error) {
      logStatus.error();
      debug('执行任务失败', {
        error
      });
      throwError(error as Error, 'SweepWidget.doTask');
      return false;
    }
  }

  /**
   * 检查用户是否已登录的私有方法
   *
   * @remarks
   * 该方法检查页面中是否存在 Twitter 登录按钮。
   * 如果存在，则模拟点击该按钮以进行登录。
   * 如果在过程中发生错误，则记录错误信息并返回 false。
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @returns 如果用户已登录，则返回 true；否则返回 false。
   */
  #checkLogin(): boolean {
    try {
      debug('检查登录状态');
      if ($('#twitter_login_button').length > 0) {
        debug('点击 Twitter 登录按钮');
        $('#twitter_login_button')[0].click();
      }
      debug('登录检查完成');
      return true;
    } catch (error) {
      debug('检查登录失败', {
        error
      });
      throwError(error as Error, 'SweepWidget.checkLogin');
      return false;
    }
  }

  /**
   * 获取抽奖ID的方法
   *
   * @remarks
   * 该方法从当前窗口的URL中提取抽奖ID。
   * 使用正则表达式匹配URL中的抽奖ID部分。
   * 如果成功匹配到抽奖ID，则将其赋值给实例属性 `giveawayId` 并返回 true。
   * 如果未能匹配到抽奖ID，则返回 false，由初始化日志显示错误。
   *
   * 已捕获的异常通过失败返回值交付，不会从对应的 catch 分支继续抛出。
   *
   * @returns 如果成功获取抽奖ID，则返回 true；否则返回 false。
   */
  #getGiveawayId(): boolean {
    try {
      debug('开始获取抽奖ID');
      const giveawayId = window.location.href.match(/\/view\/([\d]+)/)?.[1];
      if (!giveawayId) {
        debug('获取抽奖ID失败');
        return false;
      }

      this.giveawayId = giveawayId;
      debug('获取抽奖ID成功', {
        giveawayId
      });
      return true;
    } catch (error) {
      debug('获取抽奖ID出错', {
        error
      });
      throwError(error as Error, 'SweepWidget.getGiveawayId');
      return false;
    }
  }
}

export default SweepWidget;

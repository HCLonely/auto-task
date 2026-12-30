/*
 * @Author       : HCLonely
 * @Date         : 2021-10-13 13:55:36
 * @LastEditTime : 2026-09-28 17:38:06
 * @LastEditors  : HCLonely
 * @FilePath     : /auto-task/src/scripts/tools/httpRequest.ts
 * @Description  : http请求函数封装
 */
import type { httpRequestOptions, httpResponse } from './httpRequest.types';
import throwError from './throwError';
import { debug } from './debug';

/**
 * HTTP 请求头接口定义
 * @interface Headers
 * @description 用于存储 HTTP 请求/响应头的键值对
 */
interface Headers {
  [key: string]: string | Array<string>;
}

/**
 * 解析 HTTP 头字符串为对象
 *
 * @remarks
 * 该函数将原始的 HTTP 头字符串解析为结构化的对象。
 * 处理多值头部（如 set-cookie）时会将值转换为数组。
 * 如果输入为空，则返回空对象。
 *
 * @param headerString - HTTP 头字符串，每行一个头部
 * @returns 解析后的头部对象
 */
const parseHeaders = (headerString?: string): Headers => {
  debug('开始解析HTTP头');
  const headers: Headers = {};
  if (!headerString) {
    debug('HTTP头为空，返回空对象');
    return headers;
  }

  headerString.split('\n').forEach((header: string) => {
    const [name, ...values] = header.trim().split(':');
    const value = values.join(':').trim();
    if (!name || !value) {
      return;
    }

    if (headers[name]) {
      headers[name] = Array.isArray(headers[name]) ? [...headers[name] as Array<string>, value] : [headers[name] as string, value];
    } else {
      headers[name] = value;
    }
  });

  if (headers['set-cookie'] && !Array.isArray(headers['set-cookie'])) {
    headers['set-cookie'] = [headers['set-cookie'] as string];
  }

  debug('HTTP头解析完成');
  return headers;
};

/**
 * 处理 HTTP 响应数据
 *
 * @remarks
 * 该函数处理 HTTP 响应数据，包括：
 * 1. 解析响应头
 * 2. 设置最终 URL
 * 3. 如果响应类型为 JSON，尝试解析响应文本
 *
 * @param data - 原始响应数据
 * @param options - 请求配置选项
 */
const processResponse = (data: any, options: httpRequestOptions): void => {
  debug('开始处理响应数据', {
    responseType: options.responseType
  });
  const headers = parseHeaders(data.responseHeaders);
  data.responseHeadersText = data.responseHeaders;
  data.responseHeaders = headers;
  data.finalUrl = headers.location || data.finalUrl;
  debug('响应头处理完成');

  if (options.responseType === 'json' && data?.response && typeof data.response !== 'object') {
    debug('尝试解析JSON响应');
    try {
      data.response = JSON.parse(data.responseText);
      debug('JSON解析成功');
    } catch {
      debug('JSON解析失败，保持原始响应');
    }
  }
};

/**
 * 发送 HTTP 请求并返回响应结果
 *
 * @remarks
 * 该函数使用 GM_xmlhttpRequest 发送 HTTP 请求，支持以下特性：
 * 1. 自动重试（最多2次）
 * 2. 超时处理（默认30秒）
 * 3. 错误处理
 * 4. 响应数据处理（包括头部解析和 JSON 解析）
 * 5. 调试日志
 *
 * 响应状态码说明：
 * - 600: 成功
 * - 601: 超时
 * - 602: 已中止
 * - 603: 请求错误
 * - 604: JavaScript 错误
 *
 * @param options - 请求配置选项，包括 URL、方法、数据等
 * @param times - 当前重试次数，默认为 0
 * @returns HTTP 响应对象的 Promise
 */
const httpRequest = async (options: httpRequestOptions, times = 0): Promise<httpResponse> => {
  debug('开始HTTP请求', {
    method: options.method,
    retryTimes: times
  });
  if (window.TRACE) {
    console.trace('%cAuto-Task[Trace]:', 'color:blue');
  }
  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let missingCallback = false;
    const result = await new Promise<httpResponse>((resolve) => {
      const requestObj: httpRequestOptions = {
        fetch: true,
        timeout: 30000,
        /**
         * 处理请求超时事件。
         *
         * @param data - 待处理的数据。
         */
        ontimeout: (data) => {
          resolve({
            result: 'Error',
            statusText: 'Timeout',
            status: 601,
            data,
            options
          });
        },
        /**
         * 处理请求中止事件。
         */
        onabort: () => {
          resolve({
            result: 'Error',
            statusText: 'Aborted',
            status: 602,
            data: undefined,
            options
          });
        },
        /**
         * 处理请求失败事件。
         *
         * @param data - 待处理的数据。
         */
        onerror: (data) => {
          resolve({
            result: 'Error',
            statusText: 'Error',
            status: 603,
            data,
            options
          });
        },
        /**
         * 处理请求加载完成事件。
         *
         * @param data - 待处理的数据。
         */
        onload: (data) => {
          resolve({
            result: 'Success',
            statusText: 'Load',
            status: 600,
            data,
            options
          });
        },
        ...options,
        responseType: options.dataType || options.responseType
      };

      // @ts-ignore
      const request = GM_xmlhttpRequest(requestObj);
      // 优先等待管理器的原生超时事件。没有任何回调时也要结束等待，避免重复提交结果未知的请求。
      if (requestObj.timeout && requestObj.timeout > 0) {
        timer = setTimeout(() => {
          missingCallback = true;
          resolve({
            result: 'Error',
            statusText: 'Timeout',
            status: 601,
            options
          });
          try {
            request?.abort?.();
          } catch {
            debug('超时请求无法中止');
          }
        }, requestObj.timeout + 1000);
      }
    }).finally(() => {
      clearTimeout(timer);
    });
    // 回调只交付结果。解析异常在此处由外层 catch 处理，避免请求一直等待或重复提交。
    if (result.status === 600) {
      processResponse(result.data, options);
    }
    debug('收到HTTP请求结果', {
      status: result.status,
      statusText: result.statusText,
      httpStatus: result.data?.status
    });
    if (result.status !== 600 && !missingCallback && times < 2) {
      debug('请求失败，准备重试', {
        status: result.status,
        retryTimes: times + 1
      });
      return await httpRequest(options, times + 1);
    }
    debug('请求完成', {
      status: result.status,
      result: result.result
    });
    return result;
  } catch (error) {
    debug('请求发生JavaScript错误');
    throwError(error as Error, 'httpRequest');
    return {
      result: 'JsError',
      statusText: 'Error',
      status: 604,
      error: error as Error,
      options
    };
  }
};

export default httpRequest;

/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface DsSpectralClass {
  created_at?: string;
  creator_id?: number;
  description?: string;
  id?: number;
  image_key?: string;
  /** Дополнительные поля для API ответов */
  image_url?: string;
  is_liked?: number;
  is_mine?: number;
  likes_count?: number;
  name?: string;
  pl_intercept?: number;
  pl_slope?: number;
  updated_at?: string;
  video_key?: string;
  video_url?: string;
}

export interface DsUser {
  id?: number;
  login?: string;
}

export interface HandlerCepheidCredentials {
  /** @example "cepheid_observer" */
  login: string;
  /** @example "observation2026" */
  password: string;
}

export interface HandlerCepheidLike {
  /** @example 1 */
  like: number;
}

export interface HandlerCepheidLoginResponse {
  access_token?: string;
  /** @example 3600 */
  expires_in?: number;
  /** @example "Bearer" */
  token_type?: string;
  user?: DsUser;
}

export interface HandlerCepheidPublication {
  /** @example "Калибровка зависимости период–светимость" */
  description?: string;
  /** @example -1.4 */
  pl_intercept: number;
  /** @example -2.76 */
  pl_slope: number;
}

import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HeadersDefaults,
  ResponseType,
} from "axios";
import axios from "axios";

export type QueryParamsType = Record<string | number, any>;

export interface FullRequestParams
  extends Omit<AxiosRequestConfig, "data" | "params" | "url" | "responseType"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseType;
  /** request body */
  body?: unknown;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown>
  extends Omit<AxiosRequestConfig, "data" | "cancelToken"> {
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<AxiosRequestConfig | void> | AxiosRequestConfig | void;
  secure?: boolean;
  format?: ResponseType;
}

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public instance: AxiosInstance;
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private secure?: boolean;
  private format?: ResponseType;

  constructor({
    securityWorker,
    secure,
    format,
    ...axiosConfig
  }: ApiConfig<SecurityDataType> = {}) {
    this.instance = axios.create({
      ...axiosConfig,
      baseURL: axiosConfig.baseURL || "/api",
    });
    this.secure = secure;
    this.format = format;
    this.securityWorker = securityWorker;
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected mergeRequestParams(
    params1: AxiosRequestConfig,
    params2?: AxiosRequestConfig,
  ): AxiosRequestConfig {
    const method = params1.method || (params2 && params2.method);

    return {
      ...this.instance.defaults,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...((method &&
          this.instance.defaults.headers[
            method.toLowerCase() as keyof HeadersDefaults
          ]) ||
          {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected stringifyFormItem(formItem: unknown) {
    if (typeof formItem === "object" && formItem !== null) {
      return JSON.stringify(formItem);
    } else {
      return `${formItem}`;
    }
  }

  protected createFormData(input: Record<string, unknown>): FormData {
    if (input instanceof FormData) {
      return input;
    }
    return Object.keys(input || {}).reduce((formData, key) => {
      const property = input[key];
      const propertyContent: any[] =
        property instanceof Array ? property : [property];

      for (const formItem of propertyContent) {
        const isFileType = formItem instanceof Blob || formItem instanceof File;
        formData.append(
          key,
          isFileType ? formItem : this.stringifyFormItem(formItem),
        );
      }

      return formData;
    }, new FormData());
  }

  public request = async <T = any, _E = any>({
    secure,
    path,
    type,
    query,
    format,
    body,
    ...params
  }: FullRequestParams): Promise<AxiosResponse<T>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const responseFormat = format || this.format || undefined;

    if (
      type === ContentType.FormData &&
      body &&
      body !== null &&
      typeof body === "object"
    ) {
      body = this.createFormData(body as Record<string, unknown>);
    }

    if (
      type === ContentType.Text &&
      body &&
      body !== null &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
    }

    return this.instance.request({
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type ? { "Content-Type": type } : {}),
      },
      params: query,
      responseType: responseFormat,
      data: body,
      url: path,
    });
  };
}

/**
 * @title Cepheids API
 * @version 4.0
 * @baseUrl /api
 * @contact
 *
 * Спектральные классы цефеид: калибровка зависимости период–светимость, JWT и Redis blacklist.
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  cepheids = {
    /**
     * No description
     *
     * @tags Спектральные классы
     * @name ListCepheids
     * @summary Спектральные классы цефеид с фильтрацией
     * @request GET:/cepheids
     */
    listCepheids: (
      query?: {
        /** Минимальный наклон зависимости период–светимость */
        min_slope?: number;
        /** Максимальный наклон */
        max_slope?: number;
        /** Минимальный свободный член */
        min_b?: number;
        /** Максимальный свободный член */
        max_b?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<DsSpectralClass[], void>({
        path: `/cepheids`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Спектральные классы
     * @name CreateCepheidDraft
     * @summary Создание черновика спектрального класса с файлами
     * @request POST:/cepheids
     * @secure
     */
    createCepheidDraft: (
      data: {
        /** Название спектрального класса */
        name: string;
        /**
         * Изображение
         * @format binary
         */
        image?: File;
        /**
         * Короткое видео
         * @format binary
         */
        video?: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<DsSpectralClass, void>({
        path: `/cepheids`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Спектральные классы
     * @name GetCepheidDraft
     * @summary Черновик спектрального класса текущего наблюдателя
     * @request GET:/cepheids/draft
     * @secure
     */
    getCepheidDraft: (params: RequestParams = {}) =>
      this.request<DsSpectralClass, void>({
        path: `/cepheids/draft`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Спектральные классы
     * @name GetCepheidFeed
     * @summary Первый опубликованный спектральный класс
     * @request GET:/cepheids/feed
     */
    getCepheidFeed: (params: RequestParams = {}) =>
      this.request<DsSpectralClass, void>({
        path: `/cepheids/feed`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Спектральные классы
     * @name GetCepheidFeedById
     * @summary Спектральный класс по ID или следующий в ленте
     * @request GET:/cepheids/feed/{id}
     */
    getCepheidFeedById: (
      id: number,
      query?: {
        /** Следующий опубликованный класс; в конце переход к первому */
        next?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<DsSpectralClass, void>({
        path: `/cepheids/feed/${id}`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Спектральные классы
     * @name DeleteCepheid
     * @summary Логическое удаление своего спектрального класса
     * @request DELETE:/cepheids/{id}
     * @secure
     */
    deleteCepheid: (id: number, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/cepheids/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Спектральные классы
     * @name LikeCepheid
     * @summary Поставить или отменить лайк спектрального класса
     * @request POST:/cepheids/{id}/like
     * @secure
     */
    likeCepheid: (
      id: number,
      appreciation: HandlerCepheidLike,
      params: RequestParams = {},
    ) =>
      this.request<void, void>({
        path: `/cepheids/${id}/like`,
        method: "POST",
        body: appreciation,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Спектральные классы
     * @name PublishCepheid
     * @summary Публикация своего черновика спектрального класса
     * @request PUT:/cepheids/{id}/publish
     * @secure
     */
    publishCepheid: (
      id: number,
      calibration: HandlerCepheidPublication,
      params: RequestParams = {},
    ) =>
      this.request<DsSpectralClass, void>({
        path: `/cepheids/${id}/publish`,
        method: "PUT",
        body: calibration,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  users = {
    /**
     * No description
     *
     * @tags Пользователи
     * @name LoginCreate
     * @summary Вход наблюдателя цефеид
     * @request POST:/users/login
     */
    loginCreate: (
      credentials: HandlerCepheidCredentials,
      params: RequestParams = {},
    ) =>
      this.request<HandlerCepheidLoginResponse, void>({
        path: `/users/login`,
        method: "POST",
        body: credentials,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Пользователи
     * @name LogoutCreate
     * @summary Выход наблюдателя и отзыв JWT
     * @request POST:/users/logout
     * @secure
     */
    logoutCreate: (params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/users/logout`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Пользователи
     * @name RegisterCreate
     * @summary Регистрация наблюдателя цефеид
     * @request POST:/users/register
     */
    registerCreate: (
      credentials: HandlerCepheidCredentials,
      params: RequestParams = {},
    ) =>
      this.request<DsUser, void>({
        path: `/users/register`,
        method: "POST",
        body: credentials,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
}

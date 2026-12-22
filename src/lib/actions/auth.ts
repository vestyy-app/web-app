"use server"

/** Navigation hint only; store authorization remains on the backend. */

import { z } from "zod"
import {
  AUTH_STORE_ID_COOKIE,
  AUTH_ACCOUNT_TYPE_COOKIE,
  AUTH_INDICATOR_COOKIE,
} from "@/constants/auth"
import { cookies } from "next/headers"
import { runAction, type ApiResult } from "@/lib/api/action-result.ts"
import { request } from "@/lib/api/request.ts"
import {
  clearAuthCookies,
  startAuthSession,
  writeStoreSelection,
  writeAccountType,
} from "@/lib/api/auth-cookies"
import { getTranslations } from "next-intl/server"
import type {
  JwtResponse,
  LoginInput,
  SignupInput,
  ResetPasswordInput,
} from "@/lib/api/schemas"
import {
  ForgotPasswordInputSchema,
  ResetPasswordInputSchema,
  JwtResponseSchema,
  LoginInputSchema,
  SignupInputSchema,
  UserProfileSchema,
} from "@/lib/api/schemas"
import { parseInput } from "@/lib/api/validation"

export async function loginAction(
  credentials: LoginInput,
): Promise<ApiResult<{ nextPath: string }>> {
  return runAction(async () => {
    const input = parseInput(LoginInputSchema, credentials)
    const data = await request<JwtResponse>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify(input) },
      false,
    )

    if (!data || !data.accessToken) {
      const t = await getTranslations()
      throw new Error(t("errors.authTokenMissing"))
    }

    const cookieStore = await cookies()
    startAuthSession(cookieStore, JwtResponseSchema.parse(data))
    try {
      const profile = UserProfileSchema.parse(
        await request("/api/profile", {}, true, false),
      )
      writeAccountType(cookieStore, profile.accountType)
      return { nextPath: "/" }
    } catch (error) {
      clearAuthCookies(cookieStore)
      throw error
    }
  })
}

export async function signupAction(
  credentials: SignupInput,
): Promise<ApiResult<string>> {
  return runAction(() => {
    const input = parseInput(SignupInputSchema, credentials)
    return request<string>(
      "/api/auth/signup",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      false,
    )
  })
}

export async function logoutAction(): Promise<ApiResult<null>> {
  return runAction(async () => {
    clearAuthCookies(await cookies())
    return null
  })
}

export async function confirmEmailAction(
  email: string,
  pin: string,
): Promise<ApiResult<string>> {
  return runAction(() =>
    request<string>(
      "/api/auth/confirm-email",
      {
        method: "POST",
        body: JSON.stringify({
          email: parseInput(LoginInputSchema.shape.email, email),
          pin: parseInput(z.string().regex(/^[0-9]{6}$/), pin),
        }),
      },
      false,
    ),
  )
}

export async function resendConfirmationAction(
  email: string,
): Promise<ApiResult<string>> {
  return runAction(() =>
    request<string>(
      "/api/auth/resend-confirmation",
      {
        method: "POST",
        body: JSON.stringify({
          email: parseInput(LoginInputSchema.shape.email, email),
        }),
      },
      false,
    ),
  )
}

export async function forgotPasswordAction(
  email: string,
): Promise<ApiResult<string>> {
  return runAction(() => {
    const input = parseInput(ForgotPasswordInputSchema, { email })
    return request<string>(
      "/api/auth/forgot-password",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      false,
    )
  })
}

export async function resetPasswordAction(
  credentials: ResetPasswordInput,
): Promise<ApiResult<string>> {
  return runAction(async () => {
    const { confirmPassword, ...input } = parseInput(
      ResetPasswordInputSchema,
      credentials,
    )
    const message = await request<string>(
      "/api/auth/reset-password",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      false,
    )
    clearAuthCookies(await cookies())
    return message
  })
}

export async function selectStoreAction(storeId: string) {
  return runAction(async () => {
    const id = parseInput(z.uuid(), storeId)
    await request<unknown>("/api/account/stores/current", {
      headers: { "X-Store-Id": id },
    })
    writeStoreSelection(await cookies(), id)
    return { storeId: id }
  })
}

export async function clearStoreSelectionAction() {
  return runAction(async () => {
    const cookieStore = await cookies()
    cookieStore.delete(AUTH_STORE_ID_COOKIE)
    return { storeId: null }
  })
}
export async function getHeaderAccountTypeAction() {
  return runAction(async () => {
    const cookieStore = await cookies()
    if (cookieStore.get(AUTH_INDICATOR_COOKIE)?.value !== "1") return null
    const accountType = cookieStore.get(AUTH_ACCOUNT_TYPE_COOKIE)?.value
    return accountType === "PRO" ? "PRO" : "REGULAR"
  })
}

export async function getHeaderIdentityAction() {
  return runAction(async () => {
    const cookieStore = await cookies()
    if (cookieStore.get(AUTH_INDICATOR_COOKIE)?.value !== "1") return null
    const storeId = cookieStore.get(AUTH_STORE_ID_COOKIE)?.value
    const accountType =
      cookieStore.get(AUTH_ACCOUNT_TYPE_COOKIE)?.value === "PRO"
        ? "PRO" as const
        : "REGULAR" as const
    if (!storeId)
      return {
        accountType,
        storeName: null,
        storeId: null,
        storeRole: null,
        activeStore: null,
      }
    const store = z
      .object({
        shopName: z.string(),
        slug: z.string(),
        profileImageKey: z.string().nullish(),
        role: z.enum(["OWNER", "MANAGER"]),
      })
      .parse(await request("/api/account/stores/current"))
    return {
      accountType,
      storeName: store.shopName,
      storeId,
      storeRole: store.role,
      activeStore: store,
    }
  })
}

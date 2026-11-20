import type { ActionFunction } from "react-router";
import { redirect } from "react-router-dom";
import { isAxiosError } from "axios";
import { postLoginForm } from "../../utils/auth";
import { LoginError } from "../../../types/types";

const GENERIC_ERROR = "Something went wrong. Please try again.";

function hasErrorMessage(data: unknown): data is LoginError {
  return (
    typeof data === "object" &&
    data !== null &&
    typeof (data as LoginError).error === "string"
  );
}

/** Redirects to the dashboard on success, otherwise returns an error message. */
export const loginAction: ActionFunction = async ({ request }) => {
  const data = await request.formData();
  const authData = {
    username: data.get("username"),
    password: data.get("password"),
  };

  try {
    const { data: body } = await postLoginForm(authData);
    if ("username" in body && body.username) {
      return redirect("/dashboard");
    }
    return hasErrorMessage(body) ? body.error : GENERIC_ERROR;
  } catch (error) {
    // 400 (invalid input), 401 (bad credentials), 429 (rate limited), network.
    const body: unknown = isAxiosError(error) ? error.response?.data : null;
    if (hasErrorMessage(body)) {
      return body.error;
    }
    return GENERIC_ERROR;
  }
};

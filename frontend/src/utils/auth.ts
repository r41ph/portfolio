import { redirect } from "react-router-dom";
import { AxiosError, AxiosResponse } from "axios";
import { api } from "./api";
import { LoginData, LoginError, LoginResponse } from "../../types/types";

export function logout() {
  return api
    .post("/auth/logout", {}, { withCredentials: true })
    .then(() => {
      return redirect("/");
    })
    .catch((error) => {
      console.log("Logout error:", error);
      return null;
    });
}

/**
 * Logs in. The server sets the JWT as an httpOnly cookie; the body only holds
 * the username. Rejects with an AxiosError on non-2xx responses.
 */
export async function postLoginForm(
  req: LoginData,
): Promise<AxiosResponse<LoginResponse | LoginError>> {
  const response = await api.post<LoginResponse | LoginError>(
    "/auth/login",
    req,
    { withCredentials: true },
  );
  if ("username" in response.data && response.data.username) {
    sessionStorage.setItem("username", response.data.username);
  }
  return response;
}

export async function isUserLoggedIn() {
  return await api
    .get("/auth/login/status", {
      withCredentials: true,
    })
    .then((response) => {
      return response.data as boolean;
    })
    .catch((error: AxiosError) => {
      console.log("Error fetching login status: ", error?.response?.data);
      return null;
    });
}

export async function loginStatusLoader() {
  const loginStatus = await isUserLoggedIn();
  return loginStatus;
}

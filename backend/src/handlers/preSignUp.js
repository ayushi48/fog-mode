// Cognito Pre sign-up trigger: confirm new users right away (no code step),
// so judges can sign up and get straight in.
export const handler = async (event) => {
  event.response.autoConfirmUser = true;
  if (event.request?.userAttributes?.email) event.response.autoVerifyEmail = true;
  return event;
};

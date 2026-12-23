import {
  registerUserService,
  loginUserService,
  createGuestUserService,
  getUserByIdService,
} from "../service/auth.service.js";

export async function registerController(req, res) {
  try {
    const result = await registerUserService(req.body || {});
    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function loginController(req, res) {
  try {
    const result = await loginUserService(req.body || {});
    res.status(200).json({
      success: true,
      message: "Signed in successfully.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function guestLoginController(req, res) {
  try {
    const result = await createGuestUserService();
    res.status(201).json({
      success: true,
      message: "Signed in as guest.",
      data: result,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function meController(req, res) {
  try {
    const user = await getUserByIdService(req.user.id);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

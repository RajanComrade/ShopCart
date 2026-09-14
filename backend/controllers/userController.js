const User = require('../models/User');
const { sendEmail } = require('../utils/email');

// Get user profile
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update user profile
const updateUserProfile = async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone, address, updatedAt: Date.now() },
      { new: true }
    );

    res.json({ message: 'Profile updated', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');

    const isPasswordValid = await user.matchPassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const isAuthorizedAdmin = (user) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const configuredAdminEmail = (process.env.ADMIN_EMAIL || process.env.ADMIN_NOTIFICATION_EMAIL || '').trim().toLowerCase();
  return Boolean(configuredAdminEmail && user.email?.toLowerCase() === configuredAdminEmail);
};

// Get pending users for verification (Admin only)
const getPendingUsers = async (req, res) => {
  try {
    if (!isAuthorizedAdmin(req.user)) {
      return res.status(403).json({ error: 'Only admin can access this' });
    }

    const { status } = req.params;
    const validStatus = ['pending', 'verified', 'rejected'];

    if (!validStatus.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const users = await User.find({ verificationStatus: status });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Verify user (Admin only)
const verifyUser = async (req, res) => {
  try {
    if (!isAuthorizedAdmin(req.user)) {
      return res.status(403).json({ error: 'Only admin can access this' });
    }

    const { userId } = req.params;
    const { approved, verificationNotes } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      {
        verificationStatus: approved ? 'verified' : 'rejected',
        verificationNotes,
        verifiedBy: req.user.id,
        verifiedAt: new Date()
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    sendEmail({
      to: user.email,
      subject: approved ? 'Your Canteen account has been verified' : 'Your Canteen verification was rejected',
      text: approved
        ? 'Your account has been verified. You can now log in and place orders.'
        : `Your account verification was rejected.${verificationNotes ? ` Notes: ${verificationNotes}` : ''}`,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111827">
          <h2>${approved ? 'Account verified' : 'Verification rejected'}</h2>
          <p>${approved ? 'Your account has been verified. You can now log in and place orders.' : 'Your account verification was rejected.'}</p>
          ${verificationNotes ? `<p><strong>Admin notes:</strong> ${verificationNotes}</p>` : ''}
        </div>
      `,
    }).catch((error) => console.error(`User verification email failed: ${error.message}`));

    res.json({ message: 'User verification updated', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  changePassword,
  getPendingUsers,
  verifyUser
};

import React, { useContext, useRef, useState } from 'react';
import { ThemeContext } from '../../context/ThemeContext';
import { AuthContext } from '../../context/AuthContext';
import { getStorageUrl } from '../../utils/axios';

const COLOR_SWATCHES = ['#5a5ca8', '#df5584', '#fe6842', '#feb944', '#a3e635', '#10b981', '#3b82f6', '#06b6d4'];

const SettingsTab = ({
  user,
  handleLogout,
  logout,
  categories = [],
  handleCreateCategory,
  handleUpdateCategory,
  handleDeleteCategory,
}) => {
  const onLogout = handleLogout || logout;
  const { theme, toggleTheme } = useContext(ThemeContext);
  const {
    uploadProfilePicture,
    updateProfileName,
    updateEmail,
    updatePassword,
    deleteAccount,
  } = useContext(AuthContext);
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.name || '');
  const [isSavingName, setIsSavingName] = useState(false);

  // Change Email State
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [emailForm, setEmailForm] = useState({ email: user?.email || '', current_password: '' });
  const [emailStatus, setEmailStatus] = useState({ type: '', message: '' });
  const [isSavingEmail, setIsSavingEmail] = useState(false);

  // Change Password State
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Delete Account Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Category Management State
  const [categoryTab, setCategoryTab] = useState('expense');
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', color: '#5a5ca8' });
  const [categoryError, setCategoryError] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  const filteredCategories = categories.filter(c => c.type === categoryTab);

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    setCategoryError('');
    setIsSavingCategory(true);

    const payload = {
      name: categoryForm.name.trim(),
      type: categoryTab,
      color: categoryForm.color,
    };

    const result = editingCategory
      ? await handleUpdateCategory(editingCategory.id, payload)
      : await handleCreateCategory(payload);

    setIsSavingCategory(false);

    if (result?.ok) {
      setEditingCategory(null);
      setCategoryForm({ name: '', color: '#5a5ca8' });
    } else if (result?.message) {
      setCategoryError(result.message);
    }
  };

  const handleStartEditCategory = (cat) => {
    setEditingCategory(cat);
    setCategoryForm({ name: cat.name, color: cat.color || '#5a5ca8' });
    setCategoryError('');
  };

  const handleCancelEditCategory = () => {
    setEditingCategory(null);
    setCategoryForm({ name: '', color: '#5a5ca8' });
    setCategoryError('');
  };

  const handleRemoveCategory = async (cat) => {
    setCategoryError('');
    const result = await handleDeleteCategory(cat);
    if (result && !result.ok && !result.cancelled && result.message) {
      setCategoryError(result.message);
    }
    if (result?.ok && editingCategory?.id === cat.id) {
      handleCancelEditCategory();
    }
  };

  const handleSaveName = async () => {
    if (!newName.trim() || newName === user?.name) {
      setIsEditingName(false);
      return;
    }
    setIsSavingName(true);
    try {
      await updateProfileName(newName);
      setIsEditingName(false);
    } catch (error) {
      console.error("Failed to save name", error);
    } finally {
      setIsSavingName(false);
    }
  };

  const getFirstError = (err, fallback) => {
    const errors = err.response?.data?.errors;
    if (errors) {
      const firstKey = Object.keys(errors)[0];
      if (firstKey && errors[firstKey]?.[0]) return errors[firstKey][0];
    }
    return err.response?.data?.message || fallback;
  };

  const handleSaveEmail = async (e) => {
    e.preventDefault();
    setEmailStatus({ type: '', message: '' });
    if (!emailForm.email.trim() || emailForm.email.trim().toLowerCase() === user?.email?.toLowerCase()) {
      setIsEditingEmail(false);
      return;
    }
    setIsSavingEmail(true);
    try {
      await updateEmail(emailForm.email.trim(), emailForm.current_password);
      setEmailForm(prev => ({ ...prev, current_password: '' }));
      setIsEditingEmail(false);
      setEmailStatus({ type: 'success', message: 'Email updated successfully.' });
    } catch (error) {
      setEmailStatus({ type: 'error', message: getFirstError(error, 'Failed to update email.') });
    } finally {
      setIsSavingEmail(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPasswordStatus({ type: '', message: '' });
    if (passwordForm.password !== passwordForm.password_confirmation) {
      setPasswordStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }
    setIsSavingPassword(true);
    try {
      await updatePassword(
        passwordForm.current_password,
        passwordForm.password,
        passwordForm.password_confirmation
      );
      setPasswordForm({ current_password: '', password: '', password_confirmation: '' });
      setIsChangingPassword(false);
      setPasswordStatus({ type: 'success', message: 'Password updated successfully.' });
    } catch (error) {
      setPasswordStatus({ type: 'error', message: getFirstError(error, 'Failed to update password.') });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleConfirmDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError('');
    setIsDeletingAccount(true);
    try {
      await deleteAccount(deletePassword);
    } catch (error) {
      setDeleteError(getFirstError(error, 'Failed to delete account.'));
      setIsDeletingAccount(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsUploading(true);
      try {
        await uploadProfilePicture(file);
      } catch (err) {
        console.error("Failed to upload profile picture", err);
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <div className="animate-fade-in-up space-y-6 max-w-2xl mx-auto">
      <div className="bg-white dark:bg-[#3a3a3a] p-6 rounded-xl shadow-sm border border-gray-200 dark:border-[#4a4a4a]">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-bajet-cream mb-4">Profile Information</h3>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto flex-1 min-w-0">
            <div className="relative group shrink-0">
              {user?.profile_picture ? (
                <img src={getStorageUrl(user.profile_picture)} alt="Profile" className="w-16 h-16 rounded-full object-cover border-2 border-bajet-purple shadow-[0_0_15px_rgba(90,92,168,0.3)]" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-[#2f2f2f] border-2 border-bajet-purple text-gray-800 dark:text-bajet-cream font-bold flex items-center justify-center text-2xl shadow-[0_0_15px_rgba(90,92,168,0.3)]">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                title="Change Profile Picture"
              >
                {isUploading ? (
                  <svg className="animate-spin w-5 h-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                ) : (
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                )}
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            </div>
            <div className="flex-1 min-w-0">
              {isEditingName ? (
                <div className="flex items-center gap-2 mb-1">
                  <input 
                    type="text" 
                    value={newName} 
                    onChange={(e) => setNewName(e.target.value)} 
                    className="bg-gray-100 dark:bg-[#2f2f2f] text-gray-800 dark:text-bajet-cream rounded px-2 py-1 text-base sm:text-lg font-bold outline-none border border-bajet-purple flex-1 min-w-[120px] max-w-[200px]"
                    autoFocus
                  />
                  <button onClick={handleSaveName} disabled={isSavingName} className="text-bajet-purple dark:text-bajet-yellow p-1 rounded hover:bg-gray-100 dark:hover:bg-[#4a4a4a] shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                  </button>
                  <button onClick={() => {setIsEditingName(false); setNewName(user?.name);}} className="text-gray-500 hover:text-red-500 p-1 rounded hover:bg-gray-100 dark:hover:bg-[#4a4a4a] shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="font-bold text-gray-800 dark:text-bajet-cream text-lg truncate">{user?.name || 'User'}</p>
                  <button onClick={() => {setNewName(user?.name); setIsEditingName(true);}} className="text-gray-400 hover:text-bajet-purple dark:hover:text-bajet-yellow transition-colors shrink-0" title="Edit Username">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <p className="text-gray-500 dark:text-gray-400 text-sm truncate">{user?.email || 'user@example.com'}</p>
                <button
                  type="button"
                  onClick={() => {
                    setEmailForm({ email: user?.email || '', current_password: '' });
                    setEmailStatus({ type: '', message: '' });
                    setIsEditingEmail(!isEditingEmail);
                  }}
                  className="text-gray-400 hover:text-bajet-purple dark:hover:text-bajet-yellow transition-colors shrink-0"
                  title="Change Email"
                  aria-label="Change Email"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                </button>
              </div>
            </div>
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-full sm:w-auto shrink-0 px-4 py-2 text-sm bg-gray-50 dark:bg-[#2f2f2f] hover:bg-gray-100 dark:hover:bg-[#4a4a4a] text-gray-700 dark:text-gray-300 font-medium rounded-lg border border-gray-200 dark:border-[#4a4a4a] transition-colors whitespace-nowrap"
          >
            {isUploading ? 'Uploading...' : 'Change Picture'}
          </button>
        </div>

        {emailStatus.message && !isEditingEmail && (
          <p className={`mt-3 text-xs font-medium ${emailStatus.type === 'success' ? 'text-green-600 dark:text-[#a3e635]' : 'text-bajet-pink'}`}>
            {emailStatus.message}
          </p>
        )}

        {isEditingEmail && (
          <form onSubmit={handleSaveEmail} className="mt-4 pt-4 border-t border-gray-200 dark:border-[#4a4a4a] space-y-3">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-bajet-cream">Change Email Address</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                value={emailForm.email}
                onChange={(e) => setEmailForm(prev => ({ ...prev, email: e.target.value }))}
                placeholder="New email address"
                required
                className="w-full bg-gray-50 dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream rounded-lg px-3 py-2 text-sm border border-gray-200 dark:border-[#4a4a4a] outline-none focus:border-bajet-purple"
              />
              <input
                type="password"
                value={emailForm.current_password}
                onChange={(e) => setEmailForm(prev => ({ ...prev, current_password: e.target.value }))}
                placeholder="Current password to confirm"
                required
                className="w-full bg-gray-50 dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream rounded-lg px-3 py-2 text-sm border border-gray-200 dark:border-[#4a4a4a] outline-none focus:border-bajet-purple"
              />
            </div>
            {emailStatus.message && (
              <p className={`text-xs font-medium ${emailStatus.type === 'success' ? 'text-green-600 dark:text-[#a3e635]' : 'text-bajet-pink'}`}>
                {emailStatus.message}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setIsEditingEmail(false); setEmailStatus({ type: '', message: '' }); }}
                className="px-3 py-1.5 text-xs font-medium bg-gray-100 dark:bg-[#2f2f2f] text-gray-700 dark:text-gray-300 rounded-lg border border-gray-200 dark:border-[#4a4a4a]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEmail}
                className="px-4 py-1.5 text-xs font-medium bg-bajet-purple text-bajet-cream rounded-lg hover:bg-[#6c6ebe] transition-colors disabled:opacity-50"
              >
                {isSavingEmail ? 'Saving...' : 'Update Email'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white dark:bg-[#3a3a3a] p-6 rounded-xl shadow-sm border border-gray-200 dark:border-[#4a4a4a]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-bajet-cream">Categories</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Create and manage your custom expense &amp; income categories</p>
          </div>
          <div className="flex bg-gray-100 dark:bg-[#2f2f2f] rounded-lg p-1 border border-gray-200 dark:border-[#4a4a4a] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => { setCategoryTab('expense'); handleCancelEditCategory(); }}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${categoryTab === 'expense' ? 'bg-bajet-pink text-white shadow' : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-bajet-cream'}`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => { setCategoryTab('income'); handleCancelEditCategory(); }}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${categoryTab === 'income' ? 'bg-[#a3e635] text-gray-900 shadow' : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-bajet-cream'}`}
            >
              Income
            </button>
          </div>
        </div>

        <form onSubmit={handleCategorySubmit} className="mb-4 p-4 rounded-lg bg-gray-50 dark:bg-[#2f2f2f] border border-gray-200 dark:border-[#4a4a4a] space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={categoryForm.color}
              onChange={(e) => setCategoryForm(prev => ({ ...prev, color: e.target.value }))}
              className="w-10 h-10 rounded-lg cursor-pointer border border-gray-200 dark:border-[#4a4a4a] bg-transparent shrink-0"
              title="Pick category color"
            />
            <input
              type="text"
              value={categoryForm.name}
              onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder={editingCategory ? 'Rename category' : `Add custom ${categoryTab} category...`}
              maxLength={50}
              required
              className="flex-1 min-w-0 bg-white dark:bg-[#3a3a3a] text-gray-900 dark:text-bajet-cream rounded-lg px-3 py-2 text-sm border border-gray-200 dark:border-[#4a4a4a] outline-none focus:border-bajet-purple"
            />
            <button
              type="submit"
              disabled={isSavingCategory}
              className="px-4 py-2 text-sm font-medium bg-bajet-purple text-bajet-cream rounded-lg hover:bg-[#6c6ebe] transition-colors shrink-0 disabled:opacity-50"
            >
              {editingCategory ? 'Save' : 'Add'}
            </button>
            {editingCategory && (
              <button
                type="button"
                onClick={handleCancelEditCategory}
                className="px-3 py-2 text-sm bg-gray-200 dark:bg-[#3a3a3a] text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-[#4a4a4a] transition-colors shrink-0"
              >
                Cancel
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-gray-500 dark:text-gray-400">Quick colors:</span>
            {COLOR_SWATCHES.map(swatch => (
              <button
                key={swatch}
                type="button"
                onClick={() => setCategoryForm(prev => ({ ...prev, color: swatch }))}
                className={`w-5 h-5 rounded-full transition-transform ${categoryForm.color.toLowerCase() === swatch ? 'scale-125 ring-2 ring-offset-1 ring-bajet-purple dark:ring-offset-[#2f2f2f]' : 'hover:scale-110'}`}
                style={{ backgroundColor: swatch }}
                aria-label={`Select color ${swatch}`}
              />
            ))}
          </div>

          {categoryError && (
            <p className="text-xs font-medium text-bajet-pink">{categoryError}</p>
          )}
        </form>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-[#4a4a4a]">
          {filteredCategories.map(cat => {
            const isDefault = cat.user_id === null || cat.user_id === undefined;
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-gray-50 dark:bg-[#2f2f2f] border border-gray-200 dark:border-[#4a4a4a]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color || '#ccc' }}
                  />
                  <span className="text-sm font-medium text-gray-800 dark:text-bajet-cream truncate">{cat.name}</span>
                </div>

                {isDefault ? (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-200 dark:bg-[#3a3a3a] text-gray-500 dark:text-gray-400 shrink-0">
                    Default
                  </span>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEditCategory(cat)}
                      className="p-1.5 text-gray-400 hover:text-bajet-purple dark:hover:text-bajet-yellow rounded transition-colors"
                      title="Edit Category"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(cat)}
                      className="p-1.5 text-gray-400 hover:text-bajet-pink rounded transition-colors"
                      title="Delete Category"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white dark:bg-[#3a3a3a] p-6 rounded-xl shadow-sm border border-gray-200 dark:border-[#4a4a4a]">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-bajet-cream mb-4">Account</h3>
        
        <div className="flex items-center justify-between py-4 border-b border-gray-200 dark:border-[#4a4a4a]">
          <div>
            <h4 className="font-medium text-gray-800 dark:text-bajet-cream">Dark Mode</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400">Toggle dark and light themes</p>
          </div>
          <button 
            onClick={toggleTheme}
            className={`w-14 h-7 flex items-center rounded-full p-1 transition-colors ${theme === 'dark' ? 'bg-bajet-purple' : 'bg-gray-300'}`}
          >
            <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${theme === 'dark' ? 'translate-x-7' : 'translate-x-0'}`}></div>
          </button>
        </div>

        <div className="py-4 border-b border-gray-200 dark:border-[#4a4a4a] mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-gray-800 dark:text-bajet-cream">Password</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">Update your account password</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsChangingPassword(!isChangingPassword);
                setPasswordStatus({ type: '', message: '' });
              }}
              className="px-3 py-1.5 text-sm bg-gray-50 dark:bg-[#2f2f2f] hover:bg-gray-100 dark:hover:bg-[#4a4a4a] text-gray-700 dark:text-gray-300 font-medium rounded-lg border border-gray-200 dark:border-[#4a4a4a] transition-colors"
            >
              {isChangingPassword ? 'Close' : 'Change Password'}
            </button>
          </div>

          {passwordStatus.message && !isChangingPassword && (
            <p className={`mt-2 text-xs font-medium ${passwordStatus.type === 'success' ? 'text-green-600 dark:text-[#a3e635]' : 'text-bajet-pink'}`}>
              {passwordStatus.message}
            </p>
          )}

          {isChangingPassword && (
            <form onSubmit={handleSavePassword} className="mt-4 space-y-3">
              <input
                type="password"
                value={passwordForm.current_password}
                onChange={(e) => setPasswordForm(prev => ({ ...prev, current_password: e.target.value }))}
                placeholder="Current password"
                required
                className="w-full bg-gray-50 dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream rounded-lg px-3 py-2 text-sm border border-gray-200 dark:border-[#4a4a4a] outline-none focus:border-bajet-purple"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  value={passwordForm.password}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="New password (min 8 chars)"
                  minLength={8}
                  required
                  className="w-full bg-gray-50 dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream rounded-lg px-3 py-2 text-sm border border-gray-200 dark:border-[#4a4a4a] outline-none focus:border-bajet-purple"
                />
                <input
                  type="password"
                  value={passwordForm.password_confirmation}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, password_confirmation: e.target.value }))}
                  placeholder="Confirm new password"
                  minLength={8}
                  required
                  className="w-full bg-gray-50 dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream rounded-lg px-3 py-2 text-sm border border-gray-200 dark:border-[#4a4a4a] outline-none focus:border-bajet-purple"
                />
              </div>
              {passwordStatus.message && (
                <p className={`text-xs font-medium ${passwordStatus.type === 'success' ? 'text-green-600 dark:text-[#a3e635]' : 'text-bajet-pink'}`}>
                  {passwordStatus.message}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsChangingPassword(false);
                    setPasswordForm({ current_password: '', password: '', password_confirmation: '' });
                    setPasswordStatus({ type: '', message: '' });
                  }}
                  className="px-3 py-1.5 text-xs font-medium bg-gray-100 dark:bg-[#2f2f2f] text-gray-700 dark:text-gray-300 rounded-lg border border-gray-200 dark:border-[#4a4a4a]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="px-4 py-1.5 text-xs font-medium bg-bajet-purple text-bajet-cream rounded-lg hover:bg-[#6c6ebe] transition-colors disabled:opacity-50"
                >
                  {isSavingPassword ? 'Updating...' : 'Save Password'}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="space-y-3">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-50 dark:bg-[#2f2f2f] border border-gray-200 dark:border-[#4a4a4a] text-bajet-pink hover:bg-gray-100 dark:hover:bg-[#4a4a4a] hover:border-bajet-pink font-medium rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            Log out of your account
          </button>

          <button
            type="button"
            onClick={() => {
              setDeletePassword('');
              setDeleteError('');
              setIsDeleteModalOpen(true);
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 border border-red-200 dark:border-red-900/50 font-medium rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            Delete Account
          </button>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-[#3a3a3a] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-gray-200 dark:border-[#4a4a4a]">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-[#4a4a4a] flex justify-between items-center bg-gray-50 dark:bg-[#2f2f2f]">
              <h2 className="text-lg font-bold text-red-600 dark:text-red-400">Delete Account</h2>
              <button onClick={() => setIsDeleteModalOpen(false)} className="text-gray-400 hover:text-bajet-pink p-1 rounded-full">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            <form onSubmit={handleConfirmDeleteAccount} className="p-6 space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                This action is permanent and will delete your profile, expenses, incomes, saving plans, and custom categories. Enter your password to confirm.
              </p>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoFocus
                className="w-full bg-gray-50 dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream rounded-lg px-3 py-2.5 text-sm border border-gray-200 dark:border-[#4a4a4a] outline-none focus:border-red-500"
              />
              {deleteError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{deleteError}</p>
              )}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2 bg-gray-100 dark:bg-[#2f2f2f] text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg border border-gray-200 dark:border-[#4a4a4a]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeletingAccount}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {isDeletingAccount ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsTab;

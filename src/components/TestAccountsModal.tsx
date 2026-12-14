import React from 'react';
import { Check, LogIn, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { READY_TEST_ACCOUNTS } from '../data/seedData';

interface TestAccountsModalProps {
  onClose: () => void;
}

export function TestAccountsModal({ onClose }: TestAccountsModalProps) {
  const {
    currentUser,
    isAuthenticated,
    activeTestAccountUid,
    switchToTestAccount,
    clearTestAccount,
    signInWithGoogle,
  } = usePlatform();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-accounts-title"
    >
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-md max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between sticky top-0 bg-[#FFFFFF] z-10">
          <div>
            <h2 id="test-accounts-title" className="text-sm font-semibold text-[#222222]">
              Switch Account
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Select a role account to view its tailored dashboard, courses, and permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account switcher"
            className="p-1 text-[#6B7280] hover:text-[#222222] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 bg-[#F7F7F7] border border-[#E5E7EB] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#222222]">Google Account (Firebase Auth)</p>
              <p className="text-xs text-[#6B7280]">
                {isAuthenticated
                  ? 'Signed in with Google.'
                  : 'Sign in with Google for your personal relational profile.'}
              </p>
            </div>
            {isAuthenticated ? (
              activeTestAccountUid ? (
                <button
                  type="button"
                  onClick={() => {
                    void clearTestAccount();
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#222222] hover:bg-[#333333] rounded-md whitespace-nowrap cursor-pointer"
                >
                  Use Google Account
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <Check className="w-3.5 h-3.5" /> Active
                </span>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  void signInWithGoogle();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] rounded-md whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>

          <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB]">
            {READY_TEST_ACCOUNTS.map((acct) => {
              const isActive = currentUser.uid === acct.uid;
              return (
                <div
                  key={acct.uid}
                  className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isActive ? 'bg-[#F7F7F7]' : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#222222]">{acct.user.displayName}</span>
                      <span aria-hidden="true" className="text-[#E5E7EB]">
                        ·
                      </span>
                      <span className="font-medium text-[#165B3C]">{acct.label}</span>
                    </div>
                    <p className="text-xs text-[#6B7280]">{acct.user.email}</p>
                    <p className="text-xs text-[#6B7280]">{acct.summary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void switchToTestAccount(acct.uid);
                      onClose();
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#222222] border border-[#E5E7EB] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    {isActive ? 'Active' : `Switch to ${acct.user.role}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

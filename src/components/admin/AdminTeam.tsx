import { useState, type FormEvent } from 'react';
import { Crown, Shield, Trash2, UserPlus } from 'lucide-react';
import { INITIAL_ADMIN_EMAILS, INITIAL_MODERATOR_EMAILS } from '../../data/defaults';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Toast';
import { deleteAdminMember, saveAdminMember } from '../../services/db';
import type { AdminRole, AdminUser } from '../../types/models';
import { formatIST } from '../../utils/format';
import { getReadableErrorMessage } from '../../firebase/errors';

interface AdminTeamProps {
  admins: AdminUser[];
  onRefresh: () => Promise<void>;
}

export function AdminTeam({ admins, onRefresh }: AdminTeamProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<AdminRole>('admin');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (INITIAL_ADMIN_EMAILS.includes(normalized)) {
      showToast('That email is already a built-in Super Admin.', 'info');
      return;
    }
    setSaving(true);
    try {
      await saveAdminMember({
        email: normalized,
        displayName,
        role,
        active: true,
        isEdit: admins.some((a) => a.email.toLowerCase() === normalized),
      });
      showToast(
        `${normalized} added as ${role === 'super_admin' ? 'Super Admin' : 'Admin (Moderator)'}.`,
        'success'
      );
      setEmail('');
      setDisplayName('');
      setRole('admin');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (member: AdminUser, updates: { role?: AdminRole; active?: boolean }) => {
    try {
      await saveAdminMember({
        email: member.email,
        displayName: member.displayName,
        role: updates.role ?? member.role,
        active: updates.active ?? member.active,
        isEdit: true,
      });
      showToast(`Updated access for ${member.email}.`, 'success');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  const handleRemove = async (member: AdminUser) => {
    try {
      await deleteAdminMember(member.email);
      showToast(`Removed admin access for ${member.email}.`, 'info');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  const currentEmail = user?.email?.toLowerCase() || '';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Team &amp; Roles</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Control who can sign in to <span className="font-mono text-xs">/admin</span> with Google. Access is enforced live by Firestore security rules.
        </p>
      </div>

      {/* Add Admin Form */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-brand-700" />
          <h2 className="text-base font-semibold text-slate-900">Invite a Friend or Staff Member</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="friend@gmail.com *"
            maxLength={120}
            className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Name (optional)"
            maxLength={100}
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <option value="admin">Admin (Moderator)</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            They just need to visit <span className="font-mono">/admin</span> and click <strong>Sign in with Google</strong> using this exact email.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            {saving ? 'Adding...' : 'Grant Access'}
          </button>
        </div>
      </form>

      {/* Role Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-brand-700 mb-2">
            <Crown className="w-4 h-4" />
            <h3 className="text-sm font-semibold text-slate-900">Super Admin</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Full control: add or revoke admins, view audit logs, change site settings &amp; pricing, manage dealers, finance/margins, warranties, claims, and delete records.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-700 mb-2">
            <Shield className="w-4 h-4" />
            <h3 className="text-sm font-semibold text-slate-900">Admin (Moderator)</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Day-to-day moderation: manage hardware listings, inventory, WTB/WTS &amp; product enquiries, service requests, and TSPC certificates. Cannot delete records, view finances/dealers, change site settings, or manage admins.
          </p>
        </div>
      </div>

      {/* Built-in Super Admin */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Built-in Super Admin</h2>
          <span className="text-xs text-slate-500">Configured in security rules</span>
        </div>
        <div className="divide-y divide-slate-100">
          {INITIAL_ADMIN_EMAILS.map((addr) => (
            <div key={addr} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-mono text-slate-900 truncate">{addr}</p>
                {addr === currentEmail && <p className="text-brand-700 font-medium mt-0.5">You</p>}
              </div>
              <span className="text-xs font-semibold text-brand-700 shrink-0">Super Admin · Locked</span>
            </div>
          ))}
        </div>
      </div>

      {/* Default Admin (Moderator) Accounts not yet customized in Firestore */}
      {INITIAL_MODERATOR_EMAILS.some((addr) => !admins.some((a) => a.email.toLowerCase() === addr)) && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Default Admin (Moderator)</h2>
            <span className="text-xs text-slate-500">Active immediately on Google Sign-In</span>
          </div>
          <div className="divide-y divide-slate-100">
            {INITIAL_MODERATOR_EMAILS.filter((addr) => !admins.some((a) => a.email.toLowerCase() === addr)).map((addr) => (
              <div key={addr} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-mono text-slate-900 truncate">{addr}</p>
                  <p className="text-slate-500 mt-0.5">Admin (Moderator) · No finance, delete, or settings access</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await saveAdminMember({
                        email: addr,
                        displayName: addr.split('@')[0],
                        role: 'admin',
                        active: false,
                        isEdit: false,
                      });
                      showToast(`Paused access for ${addr}.`, 'info');
                      await onRefresh();
                    } catch (err) {
                      showToast(getReadableErrorMessage(err), 'error');
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer shrink-0"
                >
                  Pause
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Managed Team Members */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Managed Team Members ({admins.length})</h2>
          <span className="text-xs text-slate-500">Revoking or pausing takes effect immediately</span>
        </div>
        {admins.length === 0 ? (
          <p className="p-6 text-xs text-slate-500">
            No extra admins or moderators added yet. Use the form above to invite a friend.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {admins.map((member) => (
              <div
                key={member.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">
                    {member.displayName}
                    {!member.active && <span className="ml-2 text-amber-700 font-normal">(Paused)</span>}
                  </p>
                  <p className="font-mono text-slate-500 truncate">{member.email}</p>
                  <p className="text-slate-400 mt-0.5">
                    Added by {member.addedBy} · {formatIST(member.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={member.role}
                    onChange={(e) => void handleUpdate(member, { role: e.target.value as AdminRole })}
                    aria-label={`Role for ${member.email}`}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="admin">Admin (Moderator)</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleUpdate(member, { active: !member.active })}
                    className="px-3 py-1.5 text-xs font-medium border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
                  >
                    {member.active ? 'Pause' : 'Restore'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemove(member)}
                    aria-label={`Remove ${member.email}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

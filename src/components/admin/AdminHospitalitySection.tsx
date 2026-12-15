import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  EyeOff,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useHotelData } from '../../context/HotelDataContext';
import { useToast } from '../../context/ToastContext';
import { formatUsd } from '../../lib/bookingEngine';
import { downloadRestaurantOrderReceiptPdf } from '../../lib/pdfGenerator';
import {
  Coupon,
  HOTEL_IMAGES,
  RestaurantMenuItem,
  RestaurantOrder,
  StaffMember,
  UserRole,
} from '../../types/hotel';

export const AdminRestaurantSection: React.FC = () => {
  const {
    menuItems,
    restaurantOrders,
    settings,
    saveMenuItem,
    deleteMenuItem,
    updateRestaurantOrderStatus,
  } = useHotelData();
  const { showToast } = useToast();

  const [editingItem, setEditingItem] = useState<Partial<RestaurantMenuItem> | null>(null);

  const handleOpenNew = () => {
    setEditingItem({
      id: `menu-${Date.now()}`,
      name: '',
      category: 'Coastal Mains',
      description: '',
      price: 38,
      dietary: '',
      available: true,
      image: HOTEL_IMAGES.dining,
    });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name) return;
    await saveMenuItem({
      id: editingItem.id || `menu-${Date.now()}`,
      name: editingItem.name.trim(),
      category: editingItem.category || 'Coastal Mains',
      description: editingItem.description?.trim() || '',
      price: Number(editingItem.price || 0),
      dietary: editingItem.dietary?.trim() || '',
      available: Boolean(editingItem.available),
      image: editingItem.image || HOTEL_IMAGES.dining,
      createdAt: editingItem.createdAt,
    });
    showToast('Menu Updated', `${editingItem.name} saved to Oceanis menu.`);
    setEditingItem(null);
  };

  return (
    <div className="space-y-8">
      {/* Dining Orders & Table Reservations */}
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-semibold">Dining Orders &amp; Table Reservations</h3>
            <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
              Room service dispatches and Oceanis terrace seatings
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#101B2D]/10 dark:border-white/10 text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Guest &amp; Service</th>
                <th className="py-3 px-4">Schedule / Room</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
              {restaurantOrders.map((ord) => (
                <tr key={ord.id}>
                  <td className="py-3 px-4 font-mono-tabular text-xs font-semibold">
                    {ord.orderNumber}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{ord.guestName}</p>
                    <p className="text-xs uppercase text-[#9A7B3E] dark:text-[#C6A66B]">
                      {ord.orderType.replace('_', ' ')} · Party of {ord.partySize}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs">{ord.tableOrTime}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-medium">
                    {ord.totalAmount > 0 ? formatUsd(ord.totalAmount) : 'Reservation'}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={ord.status}
                      onChange={(e) => {
                        updateRestaurantOrderStatus(
                          ord.id,
                          e.target.value as RestaurantOrder['status']
                        );
                        showToast('Order Updated', `${ord.orderNumber} marked ${e.target.value}.`);
                      }}
                      className="px-2.5 py-1.5 rounded bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="preparing">Preparing</option>
                      <option value="served">Served</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => downloadRestaurantOrderReceiptPdf(ord, settings)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                    >
                      <Download className="w-3 h-3" />
                      <span>Receipt</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Menu Catalog Management */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl font-semibold">Oceanis Menu Catalog</h3>
          <button
            type="button"
            onClick={handleOpenNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Dish / Beverage</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {menuItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                    {item.category}
                  </span>
                  <span className="font-mono-tabular font-semibold">{formatUsd(item.price)}</span>
                </div>
                <h4 className="font-display text-xl font-semibold mt-1">{item.name}</h4>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1.5">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#101B2D]/10 dark:border-white/10 text-xs">
                <span className={item.available ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}>
                  {item.available ? 'Available' : '86 / Unavailable'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingItem({ ...item })}
                    className="p-1.5 rounded border border-[#101B2D]/15 dark:border-white/15"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteMenuItem(item.id);
                      showToast('Menu Item Removed', `${item.name} removed.`);
                    }}
                    className="p-1.5 rounded border border-red-600/25 text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#101B2D]/10 dark:border-white/10 pb-3">
              <h3 className="font-display text-2xl font-semibold">Menu Item</h3>
              <button type="button" onClick={() => setEditingItem(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveItem} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Dish Name"
                value={editingItem.name || ''}
                onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editingItem.category || 'Coastal Mains'}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      category: e.target.value as RestaurantMenuItem['category'],
                    })
                  }
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Appetizers">Appetizers</option>
                  <option value="Coastal Mains">Coastal Mains</option>
                  <option value="Cellar & Cocktails">Cellar &amp; Cocktails</option>
                  <option value="Desserts">Desserts</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editingItem.price || 0}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, price: Number(e.target.value) })
                  }
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Culinary description"
                value={editingItem.description || ''}
                onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.available)}
                  onChange={(e) => setEditingItem({ ...editingItem, available: e.target.checked })}
                />
                <span>Available for Dining &amp; Room Service</span>
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminStaffSection: React.FC = () => {
  const { staff, saveStaffMember } = useHotelData();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Partial<StaffMember> | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.fullName || !editing.roleTitle) return;
    await saveStaffMember({
      id: editing.id || `staff-${Date.now()}`,
      fullName: editing.fullName.trim(),
      roleTitle: editing.roleTitle.trim(),
      systemRole: editing.systemRole || 'receptionist',
      department: editing.department?.trim() || 'Guest Services',
      bio: editing.bio?.trim() || '',
      active: editing.active !== false,
      featuredOnAbout: Boolean(editing.featuredOnAbout),
      createdAt: editing.createdAt,
    });
    showToast('Staff Saved', `${editing.fullName} profile updated.`);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-2xl font-semibold">Staff &amp; Role Assignments</h3>
          <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
            Manage hotel team profiles, operational roles, and About Us leadership visibility
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `staff-${Date.now()}`,
              fullName: '',
              roleTitle: '',
              systemRole: 'receptionist',
              department: 'Front Office',
              bio: '',
              active: true,
              featuredOnAbout: false,
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Staff Profile</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {staff.map((st) => (
          <div
            key={st.id}
            className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-xl font-semibold">{st.fullName}</h4>
                  <p className="text-xs uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                    {st.roleTitle} · {st.department}
                  </p>
                </div>
                <span className="text-xs font-mono-tabular px-2 py-0.5 rounded bg-[#F8F5EF] dark:bg-[#101B2D]">
                  {st.systemRole}
                </span>
              </div>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-3 leading-relaxed">
                {st.bio}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#101B2D]/10 dark:border-white/10 text-xs">
              <span>
                {st.active ? 'Active' : 'Inactive'} ·{' '}
                {st.featuredOnAbout ? 'Shown on About Page' : 'Internal Only'}
              </span>
              <button
                type="button"
                onClick={() => setEditing({ ...st })}
                className="px-3 py-1 rounded border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
              >
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl font-semibold">Staff Profile</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={editing.fullName || ''}
                onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Title (e.g. Executive Concierge)"
                value={editing.roleTitle || ''}
                onChange={(e) => setEditing({ ...editing, roleTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editing.systemRole || 'receptionist'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      systemRole: e.target.value as Exclude<UserRole, 'guest'>,
                    })
                  }
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value="super_admin">super_admin</option>
                  <option value="hotel_manager">hotel_manager</option>
                  <option value="receptionist">receptionist</option>
                  <option value="accountant">accountant</option>
                </select>
                <input
                  type="text"
                  placeholder="Department"
                  value={editing.department || ''}
                  onChange={(e) => setEditing({ ...editing, department: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Short hospitality bio"
                value={editing.bio || ''}
                onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
              <div className="flex flex-col gap-2 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editing.active !== false}
                    onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  />
                  <span>Active Staff Member</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featuredOnAbout)}
                    onChange={(e) => setEditing({ ...editing, featuredOnAbout: e.target.checked })}
                  />
                  <span>Feature on Public About Us Page</span>
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminOffersSection: React.FC = () => {
  const { coupons, saveCoupon } = useHotelData();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Partial<Coupon> | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.code) return;
    await saveCoupon({
      id: editing.id || `cpn-${Date.now()}`,
      code: editing.code.trim().toUpperCase(),
      description: editing.description?.trim() || '',
      discountType: editing.discountType || 'percentage',
      value: Number(editing.value || 10),
      startDate: editing.startDate || new Date().toISOString().slice(0, 10),
      endDate: editing.endDate || '2028-12-31',
      minBookingAmount: Number(editing.minBookingAmount || 0),
      usageLimit: Number(editing.usageLimit || 100),
      usageCount: Number(editing.usageCount || 0),
      active: editing.active !== false,
      createdAt: editing.createdAt,
    });
    showToast('Offer Saved', `Coupon code ${editing.code.toUpperCase()} saved.`);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-2xl font-semibold">Promotional Offers &amp; Coupons</h3>
          <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
            Configure active booking discount codes and eligibility thresholds
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `cpn-${Date.now()}`,
              code: '',
              description: '',
              discountType: 'percentage',
              value: 15,
              startDate: new Date().toISOString().slice(0, 10),
              endDate: '2027-12-31',
              minBookingAmount: 500,
              usageLimit: 100,
              usageCount: 0,
              active: true,
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Offer</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-sm font-bold text-[#9A7B3E] dark:text-[#C6A66B]">
                  {c.code}
                </span>
                <span className={`text-xs font-semibold ${c.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                  {c.active ? 'Active' : 'Paused'}
                </span>
              </div>
              <p className="text-sm font-medium mt-2">
                {c.discountType === 'percentage' ? `${c.value}% Off` : `${formatUsd(c.value)} Credit`}
              </p>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">{c.description}</p>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-3 font-mono-tabular">
                Min Stay: {formatUsd(c.minBookingAmount)} · Used {c.usageCount}/{c.usageLimit}
              </p>
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-[#101B2D]/10 dark:border-white/10 text-xs">
              <span className="font-mono-tabular text-[#8B9099]">Ends {c.endDate}</span>
              <button
                type="button"
                onClick={() => setEditing({ ...c })}
                className="px-3 py-1 rounded border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
              >
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl font-semibold">Coupon Configuration</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Promo Code (e.g. COASTAL15)"
                value={editing.code || ''}
                onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm uppercase"
              />
              <input
                type="text"
                required
                placeholder="Description"
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editing.discountType || 'percentage'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      discountType: e.target.value as 'percentage' | 'fixed',
                    })
                  }
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed USD ($)</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={editing.value || 10}
                  onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })}
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1">Start Date</label>
                  <input
                    type="date"
                    value={editing.startDate || ''}
                    onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">End Date</label>
                  <input
                    type="date"
                    value={editing.endDate || ''}
                    onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1">Min Booking ($)</label>
                  <input
                    type="number"
                    value={editing.minBookingAmount || 0}
                    onChange={(e) =>
                      setEditing({ ...editing, minBookingAmount: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Usage Limit</label>
                  <input
                    type="number"
                    value={editing.usageLimit || 100}
                    onChange={(e) =>
                      setEditing({ ...editing, usageLimit: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editing.active !== false}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                />
                <span>Coupon is Active</span>
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminReviewsSection: React.FC = () => {
  const { reviews, updateReview } = useHotelData();
  const { showToast } = useToast();

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-2xl font-semibold">Guest Reviews Moderation</h3>
        <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
          Approve or hide guest testimonials displayed on the public homepage
        </p>
      </div>

      <div className="space-y-3">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 text-[#C6A66B]">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-[#C6A66B]" />
                  ))}
                </div>
                <span className="text-xs font-semibold">{rev.guestName}</span>
                <span className="text-xs text-[#8B9099]">
                  · {rev.guestLocation} · {rev.roomTitle}
                </span>
              </div>
              <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1]">{rev.comment}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                updateReview(rev.id, !rev.approved);
                showToast(
                  rev.approved ? 'Review Hidden' : 'Review Approved',
                  `Updated display status for ${rev.guestName}.`
                );
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 border ${
                rev.approved
                  ? 'border-emerald-600/30 text-emerald-700 dark:text-emerald-400'
                  : 'border-[#101B2D]/20 dark:border-white/20 text-[#5C6470]'
              }`}
            >
              {rev.approved ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Published (Hide)</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hidden (Approve)</span>
                </>
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

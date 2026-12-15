import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { HotelImage } from '../HotelImage';
import { StatusLabel } from '../StatusLabel';
import { useHotelData } from '../../context/HotelDataContext';
import { useToast } from '../../context/ToastContext';
import { formatUsd } from '../../lib/bookingEngine';
import { GuestProfile, HOTEL_IMAGES, Room, RoomCategory, RoomStatus } from '../../types/hotel';

export const AdminRoomsSection: React.FC = () => {
  const { rooms, categories, saveRoom, deleteRoom, saveCategory } = useHotelData();
  const { showToast } = useToast();

  const [editingRoom, setEditingRoom] = useState<Partial<Room> | null>(null);
  const [editingCat, setEditingCat] = useState<RoomCategory | null>(null);
  const [search, setSearch] = useState('');

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.roomNumber.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.bedType.toLowerCase().includes(q)
    );
  }, [rooms, search]);

  const handleOpenNewRoom = () => {
    const defaultCat = categories[0];
    setEditingRoom({
      id: `room-${Date.now()}`,
      roomNumber: String(100 + rooms.length + 1),
      floor: 1,
      categoryId: defaultCat?.id || 'cat-deluxe-king',
      title: defaultCat?.name || 'Deluxe King Room',
      description: defaultCat?.description || '',
      sizeSqFt: defaultCat?.sizeSqFt || 480,
      bedType: defaultCat?.bedType || '1 California King Bed',
      maxAdults: 2,
      maxChildren: 1,
      maxGuests: defaultCat?.maxGuests || 3,
      pricePerNight: defaultCat?.baseRate || 480,
      amenities: defaultCat?.amenities || ['Ocean View Balcony', 'Complimentary Wi-Fi'],
      images: [HOTEL_IMAGES.deluxeKing],
      status: 'available',
      featured: false,
    });
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom || !editingRoom.roomNumber || !editingRoom.title) return;
    try {
      await saveRoom({
        id: editingRoom.id || `room-${Date.now()}`,
        roomNumber: editingRoom.roomNumber.trim(),
        floor: Number(editingRoom.floor || 1),
        categoryId: editingRoom.categoryId || categories[0]?.id || 'cat-deluxe-king',
        title: editingRoom.title.trim(),
        description: editingRoom.description?.trim() || '',
        sizeSqFt: Number(editingRoom.sizeSqFt || 450),
        bedType: editingRoom.bedType?.trim() || '1 King Bed',
        maxAdults: Number(editingRoom.maxAdults || 2),
        maxChildren: Number(editingRoom.maxChildren || 1),
        maxGuests: Number(editingRoom.maxGuests || 2),
        pricePerNight: Number(editingRoom.pricePerNight || 450),
        amenities: editingRoom.amenities || [],
        images: editingRoom.images?.length ? editingRoom.images : [HOTEL_IMAGES.deluxeKing],
        status: (editingRoom.status as RoomStatus) || 'available',
        featured: Boolean(editingRoom.featured),
        createdAt: editingRoom.createdAt,
      });
      showToast('Room Saved', `Room ${editingRoom.roomNumber} has been saved.`);
      setEditingRoom(null);
    } catch (err) {
      showToast('Save Failed', err instanceof Error ? err.message : 'Unable to save room.', 'error');
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    try {
      await deleteRoom(room.id);
      showToast('Room Removed', `Room ${room.roomNumber} deleted.`);
    } catch (err) {
      showToast('Blocked', err instanceof Error ? err.message : 'Cannot delete room.', 'error');
    }
  };

  const handleQuickStatus = async (room: Room, status: RoomStatus) => {
    await saveRoom({ ...room, status });
    showToast('Room Status', `Room ${room.roomNumber} marked ${status}.`);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat) return;
    await saveCategory(editingCat);
    showToast('Category Updated', `${editingCat.name} pricing & specs updated.`);
    setEditingCat(null);
  };

  return (
    <div className="space-y-8">
      {/* Category Pricing Strip */}
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-xl font-semibold">Room Categories &amp; Base Rates</h3>
            <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
              Adjust default category nightly pricing (USD)
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-4 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-medium text-sm">{cat.name}</p>
                <p className="font-mono-tabular text-xs text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mt-0.5">
                  {formatUsd(cat.baseRate)} / night · {cat.sizeSqFt} sq ft
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCat({ ...cat })}
                className="p-2 rounded border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
                aria-label={`Edit ${cat.name}`}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Room Inventory Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8B9099] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter rooms by number or title..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#171A21] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={handleOpenNewRoom}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Room</span>
        </button>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredRooms.map((rm) => (
          <div
            key={rm.id}
            className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] w-full overflow-hidden">
                <HotelImage src={rm.images[0]} alt={rm.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-semibold text-[#9A7B3E] dark:text-[#C6A66B]">
                    Room {rm.roomNumber} · Floor {rm.floor}
                  </span>
                  <StatusLabel status={rm.status} />
                </div>
                <h4 className="font-display text-xl font-semibold">{rm.title}</h4>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                  {rm.sizeSqFt} sq ft · {rm.bedType} · Max {rm.maxGuests} guests
                </p>
                <p className="font-mono-tabular text-base font-semibold pt-1">
                  {formatUsd(rm.pricePerNight)} <span className="text-xs font-normal">/ night</span>
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between gap-2">
              <select
                value={rm.status}
                onChange={(e) => handleQuickStatus(rm, e.target.value as RoomStatus)}
                aria-label={`Status for Room ${rm.roomNumber}`}
                className="px-2.5 py-1.5 rounded bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="maintenance">Maintenance</option>
              </select>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRoom({ ...rm })}
                  className="p-2 rounded border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
                  title="Edit Room"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteRoom(rm)}
                  className="p-2 rounded border border-red-600/25 text-red-600 hover:bg-red-500/10"
                  title="Delete Room"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Room Modal */}
      {editingRoom && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingRoom(null)}
        >
          <div
            className="max-w-xl w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#101B2D]/10 dark:border-white/10">
              <h3 className="font-display text-2xl font-semibold">
                {editingRoom.createdAt ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
              </h3>
              <button type="button" onClick={() => setEditingRoom(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRoom} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Room Number *</label>
                  <input
                    type="text"
                    required
                    value={editingRoom.roomNumber || ''}
                    onChange={(e) => setEditingRoom({ ...editingRoom, roomNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <select
                    value={editingRoom.categoryId || ''}
                    onChange={(e) => setEditingRoom({ ...editingRoom, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Suite / Room Title *</label>
                <input
                  type="text"
                  required
                  value={editingRoom.title || ''}
                  onChange={(e) => setEditingRoom({ ...editingRoom, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Price / Night (USD)</label>
                  <input
                    type="number"
                    min={50}
                    value={editingRoom.pricePerNight || 0}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, pricePerNight: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Size (sq ft)</label>
                  <input
                    type="number"
                    value={editingRoom.sizeSqFt || 450}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, sizeSqFt: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Max Guests</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={editingRoom.maxGuests || 2}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, maxGuests: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Primary Photo Asset</label>
                <select
                  value={editingRoom.images?.[0] || HOTEL_IMAGES.deluxeKing}
                  onChange={(e) =>
                    setEditingRoom({
                      ...editingRoom,
                      images: [e.target.value, HOTEL_IMAGES.lobby],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value={HOTEL_IMAGES.deluxeKing}>Deluxe King Interior</option>
                  <option value={HOTEL_IMAGES.presidential}>Presidential Coastal Salon</option>
                  <option value={HOTEL_IMAGES.hero}>Cliffside Ocean Exterior</option>
                  <option value={HOTEL_IMAGES.lobby}>Grand Pavilion Suite</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingRoom.description || ''}
                  onChange={(e) => setEditingRoom({ ...editingRoom, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={Boolean(editingRoom.featured)}
                  onChange={(e) => setEditingRoom({ ...editingRoom, featured: e.target.checked })}
                />
                <span>Feature this room on the Home Page</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Save Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Category Modal */}
      {editingCat && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingCat(null)}
        >
          <div
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl font-semibold">Edit {editingCat.name}</h3>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Base Rate (USD)</label>
                <input
                  type="number"
                  value={editingCat.baseRate}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, baseRate: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingCat.description}
                  onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminGuestsSection: React.FC = () => {
  const { guests, reservations, updateGuestProfile } = useHotelData();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [selectedGuest, setSelectedGuest] = useState<GuestProfile | null>(null);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter((g) =>
      `${g.firstName} ${g.lastName} ${g.email} ${g.phone}`.toLowerCase().includes(q)
    );
  }, [guests, search]);

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuest) return;
    await updateGuestProfile(selectedGuest.id, {
      vipTier: selectedGuest.vipTier,
      notes: selectedGuest.notes,
      phone: selectedGuest.phone,
      address: selectedGuest.address,
    });
    showToast('Guest Updated', `${selectedGuest.firstName} ${selectedGuest.lastName} profile saved.`);
    setSelectedGuest(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8B9099] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests by name, email, phone..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#171A21] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>
        <div className="text-xs text-[#5C6470] dark:text-[#A0A6B1] flex items-center gap-1.5">
          <Users className="w-4 h-4 text-[#C6A66B]" />
          <span>{guests.length} Registered Guest Profiles</span>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#101B2D]/10 dark:border-white/10 text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
            <tr>
              <th className="py-3.5 px-5">Guest Name</th>
              <th className="py-3.5 px-5">Contact</th>
              <th className="py-3.5 px-5">VIP Tier</th>
              <th className="py-3.5 px-5 text-right">Stays</th>
              <th className="py-3.5 px-5 text-right">Lifetime Spend</th>
              <th className="py-3.5 px-5 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
            {filteredGuests.map((g) => {
              const guestStays = reservations.filter(
                (r) => r.guestId === g.id || r.guestEmail.toLowerCase() === g.email.toLowerCase()
              );
              const totalSpend = guestStays
                .filter((r) => r.status !== 'cancelled')
                .reduce((sum, r) => sum + r.grandTotal, 0);

              return (
                <tr key={g.id}>
                  <td className="py-3.5 px-5">
                    <p className="font-medium">
                      {g.firstName} {g.lastName}
                    </p>
                    <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                      {g.notes || 'No concierge notes'}
                    </p>
                  </td>
                  <td className="py-3.5 px-5 text-xs">
                    <p>{g.email}</p>
                    <p className="text-[#5C6470] dark:text-[#A0A6B1]">{g.phone}</p>
                  </td>
                  <td className="py-3.5 px-5 uppercase text-xs font-semibold text-[#9A7B3E] dark:text-[#C6A66B]">
                    {g.vipTier || 'standard'}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono-tabular">{guestStays.length}</td>
                  <td className="py-3.5 px-5 text-right font-mono-tabular font-medium">
                    {formatUsd(totalSpend)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedGuest({ ...g })}
                      className="px-3 py-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                    >
                      History &amp; Notes
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedGuest && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedGuest(null)}
        >
          <div
            className="max-w-lg w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#101B2D]/10 dark:border-white/10 pb-3">
              <h3 className="font-display text-2xl font-semibold">
                {selectedGuest.firstName} {selectedGuest.lastName}
              </h3>
              <button type="button" onClick={() => setSelectedGuest(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveGuest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">VIP Tier</label>
                <select
                  value={selectedGuest.vipTier || 'standard'}
                  onChange={(e) =>
                    setSelectedGuest({
                      ...selectedGuest,
                      vipTier: e.target.value as GuestProfile['vipTier'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value="standard">Standard</option>
                  <option value="gold">Gold</option>
                  <option value="platinum">Platinum</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone</label>
                <input
                  type="tel"
                  value={selectedGuest.phone}
                  onChange={(e) => setSelectedGuest({ ...selectedGuest, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Staff Preference Notes</label>
                <textarea
                  rows={3}
                  value={selectedGuest.notes || ''}
                  onChange={(e) => setSelectedGuest({ ...selectedGuest, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedGuest(null)}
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

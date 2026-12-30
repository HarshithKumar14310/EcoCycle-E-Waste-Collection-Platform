import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const WIZARD_STEPS = [
  { id: 1, label: 'Category' },
  { id: 2, label: 'Item Details' },
  { id: 3, label: 'Location' },
  { id: 4, label: 'Pickup Date' },
  { id: 5, label: 'Review' },
];

const CONDITIONS = [
  { value: 'WORKING', label: 'Working' },
  { value: 'DAMAGED', label: 'Damaged' },
  { value: 'NON_WORKING', label: 'Non-Working' },
  { value: 'BROKEN_PARTS', label: 'Broken / Parts Only' },
];

function getCalendarDays() {
  const days = [];
  const base = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    days.push({
      iso: d.toISOString().split('T')[0],
      weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
      dayNum: d.getDate(),
      month: d.toLocaleDateString(undefined, { month: 'short' }),
    });
  }
  return days;
}

export default function SubmitEwastePage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [matchingRecyclers, setMatchingRecyclers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [createdRequest, setCreatedRequest] = useState(null);
  const [stepError, setStepError] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const calendarDays = getCalendarDays();

  const [selectedPrimaryCatId, setSelectedPrimaryCatId] = useState('');
  const [items, setItems] = useState([
    {
      category_id: '',
      item_name: '',
      quantity: 1,
      item_condition: 'NON_WORKING',
      estimated_weight_kg: '',
      previewUrl: '',
    },
  ]);

  const [pickupInfo, setPickupInfo] = useState({
    pickup_address: user?.address || '',
    city: user?.city || '',
    pincode: user?.pincode || '',
    preferred_pickup_date: today,
    additional_notes: '',
    assigned_recycler_id: '',
  });

  useEffect(() => {
    const paramId = searchParams.get('categoryId');
    const paramSlug = searchParams.get('categorySlug');

    api
      .get('/categories')
      .then(({ data }) => {
        const cats = data.categories || [];
        setCategories(cats);
        let initialCat = cats[0]?.id ? String(cats[0].id) : '';
        if (paramId && cats.some((c) => String(c.id) === String(paramId))) {
          initialCat = String(paramId);
        } else if (paramSlug) {
          const found = cats.find((c) => c.slug === paramSlug);
          if (found) initialCat = String(found.id);
        }
        setSelectedPrimaryCatId(initialCat);
        setItems((prev) =>
          prev.map((it, idx) => (idx === 0 && !it.category_id ? { ...it, category_id: initialCat } : it))
        );
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [searchParams]);

  useEffect(() => {
    const selectedCatIds = [...new Set(items.map((i) => i.category_id).filter(Boolean))];
    api
      .get('/recyclers', {
        params: {
          city: pickupInfo.city,
          pincode: pickupInfo.pincode,
          categoryIds: selectedCatIds.join(','),
        },
      })
      .then(({ data }) => setMatchingRecyclers(data.recyclers || []))
      .catch(() => {});
  }, [pickupInfo.city, pickupInfo.pincode, items]);

  const selectCategoryStep1 = (catId) => {
    const strId = String(catId);
    setSelectedPrimaryCatId(strId);
    setItems((prev) =>
      prev.map((it, idx) => (idx === 0 ? { ...it, category_id: strId } : it))
    );
    setStepError('');
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        category_id: selectedPrimaryCatId || (categories[0]?.id ? String(categories[0].id) : ''),
        item_name: '',
        quantity: 1,
        item_condition: 'NON_WORKING',
        estimated_weight_kg: '',
        previewUrl: '',
      },
    ]);
  };

  const removeItemRow = (index) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItem = (index, field, value) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  };

  const handlePhotoChange = (index, file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    updateItem(index, 'previewUrl', url);
  };

  const validateAndAdvance = () => {
    setStepError('');
    if (step === 1 && !selectedPrimaryCatId) {
      setStepError('Please select an electronic waste category to continue.');
      return;
    }
    if (step === 2) {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it.category_id || !it.item_name.trim() || !it.estimated_weight_kg || Number(it.estimated_weight_kg) <= 0) {
          setStepError(`Please complete item name, category, and positive weight for Item #${i + 1}.`);
          return;
        }
      }
    }
    if (step === 3) {
      if (pickupInfo.pickup_address.trim().length < 5 || pickupInfo.city.trim().length < 2 || pickupInfo.pincode.trim().length < 4) {
        setStepError('Please enter a valid pickup address, city, and pincode.');
        return;
      }
    }
    if (step === 4 && !pickupInfo.preferred_pickup_date) {
      setStepError('Please pick a preferred collection date.');
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setStepError('');
    try {
      const payload = {
        pickup_address: pickupInfo.pickup_address.trim(),
        city: pickupInfo.city.trim(),
        pincode: pickupInfo.pincode.trim(),
        preferred_pickup_date: pickupInfo.preferred_pickup_date,
        additional_notes: pickupInfo.additional_notes.trim(),
        assigned_recycler_id: pickupInfo.assigned_recycler_id
          ? Number(pickupInfo.assigned_recycler_id)
          : null,
        items: items.map((it) => ({
          category_id: Number(it.category_id),
          item_name: it.item_name.trim(),
          quantity: Number(it.quantity),
          item_condition: it.item_condition,
          estimated_weight_kg: Number(it.estimated_weight_kg),
        })),
      };

      const { data } = await api.post('/requests', payload);
      // Celebratory success triggered ONLY after backend confirms creation
      setCreatedRequest(data.request);
      toast.success(data.message);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to submit e-waste request.');
      setStepError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const totalEstimatedWeight = items.reduce(
    (sum, item) => sum + (Number(item.estimated_weight_kg) || 0),
    0
  );

  // Celebratory Success State (only shown after API confirms)
  if (createdRequest) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-[#07130E] p-8 text-center text-[#F1F5EB] shadow-2xl"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
          className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#B6F36B] text-[#07130E]"
        >
          <Check className="h-10 w-10 stroke-[3]" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-6 space-y-2"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10291D] px-3 py-1 text-xs font-bold text-[#B6F36B]">
            <Sparkles className="h-3.5 w-3.5" />
            REQUEST REGISTERED IN MYSQL
          </span>
          <h2 className="font-display text-3xl font-bold">{createdRequest.request_code}</h2>
          <p className="text-sm text-[#F1F5EB]/75">
            Your e-waste collection request ({createdRequest.total_estimated_weight_kg} kg in{' '}
            {createdRequest.city}) is now <strong>{createdRequest.status}</strong>.
          </p>
        </motion.div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/user/requests')}
            className="rounded-full bg-[#B6F36B] px-6 py-2.5 text-sm font-bold text-[#07130E] hover:bg-[#a6ea52]"
          >
            Track Request Live
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedRequest(null);
              setStep(1);
            }}
            className="rounded-full border border-[#F1F5EB]/25 px-6 py-2.5 text-sm font-semibold text-[#F1F5EB] hover:border-[#B6F36B]"
          >
            Submit Another
          </button>
        </div>
      </motion.div>
    );
  }

  const progressPct = (step / WIZARD_STEPS.length) * 100;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Submit E-Waste Collection</h2>
        <p className="text-sm text-slate-500">
          Complete the 5-step wizard to schedule a verified electronic waste pickup.
        </p>
      </div>

      {/* Animated Progress Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>
            Step {step} of {WIZARD_STEPS.length}: {WIZARD_STEPS[step - 1].label}
          </span>
          <span className="text-forest-700">{Math.round(progressPct)}%</span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <motion.div
            className="h-full rounded-full bg-forest-700"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <div className="mt-4 grid grid-cols-5 gap-2">
          {WIZARD_STEPS.map((ws) => {
            const done = step > ws.id;
            const active = step === ws.id;
            return (
              <div
                key={ws.id}
                className={`flex items-center gap-1.5 text-xs font-semibold ${
                  active ? 'text-forest-700' : done ? 'text-emerald-600' : 'text-slate-400'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : active
                      ? 'bg-forest-700 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {done ? <Check className="h-3 w-3" /> : ws.id}
                </span>
                <span className="hidden sm:inline truncate">{ws.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {stepError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {stepError}
        </div>
      )}

      {/* Animated Wizard Body */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28 }}
              className="space-y-4"
            >
              <h3 className="text-lg font-bold text-slate-900">1. Select Primary Electronic Category</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => {
                  const selected = String(selectedPrimaryCatId) === String(cat.id);
                  return (
                    <motion.button
                      key={cat.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => selectCategoryStep1(cat.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-forest-700 bg-emerald-50 ring-2 ring-forest-700/20'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">{cat.name}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-forest-700 border border-emerald-200">
                          {cat.points_per_kg} pts/kg
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-500">{cat.description}</p>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28 }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">2. Enter Item Information</h3>
                  <p className="text-xs text-slate-500">
                    Add multiple items and optional photo previews to help recyclers prepare.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addItemRow}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-forest-700 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-forest-700 hover:bg-emerald-100"
                >
                  <Plus className="h-4 w-4" />
                  Add Another Item
                </button>
              </div>

              <div className="space-y-4">
                {items.map((item, idx) => (
                  <motion.div
                    key={idx}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Item #{idx + 1}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <div className="lg:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700">Item Name *</label>
                        <input
                          type="text"
                          value={item.item_name}
                          onChange={(e) => updateItem(idx, 'item_name', e.target.value)}
                          placeholder="e.g., MacBook Pro 2019"
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Category *</label>
                        <select
                          value={item.category_id}
                          onChange={(e) => updateItem(idx, 'category_id', e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Condition</label>
                        <select
                          value={item.item_condition}
                          onChange={(e) => updateItem(idx, 'item_condition', e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          {CONDITIONS.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">Qty *</label>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">Wt (kg) *</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            value={item.estimated_weight_kg}
                            onChange={(e) => updateItem(idx, 'estimated_weight_kg', e.target.value)}
                            placeholder="2.0"
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Image Upload Preview */}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-forest-700">
                        <ImagePlus className="h-3.5 w-3.5 text-forest-700" />
                        {item.previewUrl ? 'Change Photo' : 'Attach Photo Preview (Optional)'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handlePhotoChange(idx, e.target.files?.[0])}
                        />
                      </label>
                      {item.previewUrl && (
                        <img
                          src={item.previewUrl}
                          alt={`Preview for ${item.item_name || 'item'}`}
                          className="h-12 w-16 rounded-lg border border-slate-200 object-cover"
                        />
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28 }}
              className="space-y-4"
            >
              <h3 className="text-lg font-bold text-slate-900">3. Choose Pickup Location</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Pickup Address *</label>
                  <input
                    type="text"
                    value={pickupInfo.pickup_address}
                    onChange={(e) =>
                      setPickupInfo((p) => ({ ...p, pickup_address: e.target.value }))
                    }
                    placeholder="Street, apartment, landmark"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">City *</label>
                  <input
                    type="text"
                    value={pickupInfo.city}
                    onChange={(e) => setPickupInfo((p) => ({ ...p, city: e.target.value }))}
                    placeholder="Bengaluru"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Pincode *</label>
                  <input
                    type="text"
                    value={pickupInfo.pincode}
                    onChange={(e) => setPickupInfo((p) => ({ ...p, pincode: e.target.value }))}
                    placeholder="560001"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Additional Pickup Notes
                  </label>
                  <input
                    type="text"
                    value={pickupInfo.additional_notes}
                    onChange={(e) =>
                      setPickupInfo((p) => ({ ...p, additional_notes: e.target.value }))
                    }
                    placeholder="Gate code, fragile battery warning, etc."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28 }}
              className="space-y-6"
            >
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  4. Select Preferred Pickup Date &amp; Partner
                </h3>
                <p className="text-xs text-slate-500">
                  Pick a convenient date from the interactive calendar below or enter a custom date.
                </p>
              </div>

              {/* Interactive 14-day Calendar Strip + Date Picker */}
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {calendarDays.map((day) => {
                    const active = pickupInfo.preferred_pickup_date === day.iso;
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() =>
                          setPickupInfo((p) => ({ ...p, preferred_pickup_date: day.iso }))
                        }
                        className={`flex flex-col items-center rounded-xl border py-2.5 text-xs transition-all ${
                          active
                            ? 'border-forest-700 bg-forest-700 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                        }`}
                      >
                        <span className="text-[10px] opacity-80">{day.weekday}</span>
                        <span className="mt-0.5 text-base font-bold">{day.dayNum}</span>
                        <span className="text-[10px] opacity-80">{day.month}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-forest-700" />
                  <input
                    type="date"
                    min={today}
                    value={pickupInfo.preferred_pickup_date}
                    onChange={(e) =>
                      setPickupInfo((p) => ({ ...p, preferred_pickup_date: e.target.value }))
                    }
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              {/* Optional Approved Recycler Match */}
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-sm font-bold text-slate-900">
                  Matched Approved Recyclers (Optional)
                </h4>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs ${
                      !pickupInfo.assigned_recycler_id
                        ? 'border-forest-700 bg-emerald-50'
                        : 'border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="rec_pick"
                      checked={!pickupInfo.assigned_recycler_id}
                      onChange={() => setPickupInfo((p) => ({ ...p, assigned_recycler_id: '' }))}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="font-bold text-slate-900">Admin Queue Assignment</p>
                      <p className="text-slate-500">Let an administrator assign the best recycler.</p>
                    </div>
                  </label>
                  {matchingRecyclers.map((rec) => {
                    const checked = String(pickupInfo.assigned_recycler_id) === String(rec.id);
                    return (
                      <label
                        key={rec.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs ${
                          checked ? 'border-forest-700 bg-emerald-50' : 'border-slate-200'
                        }`}
                      >
                        <input
                          type="radio"
                          name="rec_pick"
                          checked={checked}
                          onChange={() =>
                            setPickupInfo((p) => ({ ...p, assigned_recycler_id: String(rec.id) }))
                          }
                          className="mt-0.5"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{rec.organization_name}</span>
                            {rec.match_score > 0 && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-forest-800">
                                {rec.match_score}%
                              </span>
                            )}
                          </div>
                          <p className="text-slate-500">
                            {rec.city} ({rec.pincode}) • {rec.service_radius_km} km
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div
              key="step-5"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28 }}
              className="space-y-4"
            >
              <h3 className="text-lg font-bold text-slate-900">5. Review &amp; Submit Request</h3>
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 text-forest-700" />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-500">Pickup Address</p>
                    <p className="font-bold text-slate-900">{pickupInfo.pickup_address}</p>
                    <p className="text-slate-600">
                      {pickupInfo.city} - {pickupInfo.pincode}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 text-forest-700" />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-500">Preferred Date</p>
                    <p className="font-bold text-slate-900">{pickupInfo.preferred_pickup_date}</p>
                    <p className="text-slate-600">
                      Total Est. Weight: {totalEstimatedWeight.toFixed(2)} kg
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 text-forest-700" />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-500">Recycler Partner</p>
                    <p className="font-bold text-slate-900">
                      {matchingRecyclers.find(
                        (r) => String(r.id) === String(pickupInfo.assigned_recycler_id)
                      )?.organization_name || 'Admin Queue Assignment'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Package className="h-4 w-4 text-forest-700" />
                  Items ({items.length})
                </h4>
                <div className="divide-y divide-slate-100 text-sm">
                  {items.map((it, idx) => {
                    const catName =
                      categories.find((c) => String(c.id) === String(it.category_id))?.name || '';
                    return (
                      <div key={idx} className="flex items-center justify-between py-2">
                        <div>
                          <span className="font-semibold text-slate-900">{it.item_name}</span>
                          <span className="ml-2 text-xs text-slate-500">
                            ({catName} • Qty {it.quantity} • {it.item_condition.replace(/_/g, ' ')})
                          </span>
                        </div>
                        <span className="font-bold text-forest-700">{it.estimated_weight_kg} kg</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Footer */}
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((s) => s - 1) : navigate('/user'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            {step > 1 ? 'Previous' : 'Back to Overview'}
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={validateAndAdvance}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-forest-800 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Submitting to Database...' : 'Submit Collection Request'}
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}

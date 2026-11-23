import React, { useState } from 'react';
import { 
  Compass, 
  Plus, 
  Volume2, 
  MapPin, 
  Navigation, 
  Trash2, 
  Search,
  Check,
  X
} from 'lucide-react';
import { FamiliarPlace } from '../types';
import { speakText } from '../utils/speech';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';

interface FamiliarPlacesViewProps {
  places: FamiliarPlace[];
  onAddPlace: (place: Omit<FamiliarPlace, 'id' | 'createdAt'>) => void;
  onDeletePlace: (id: string) => void;
  onUpdatePlace?: (place: FamiliarPlace) => void;
}

export const FamiliarPlacesView: React.FC<FamiliarPlacesViewProps> = ({
  places,
  onAddPlace,
  onDeletePlace,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlace, setNewPlace] = useState<{
    name: string;
    description: string;
    directions: string;
    photoUrl: string;
  }>({
    name: '',
    description: '',
    directions: '',
    photoUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
  });

  const filteredPlaces = places.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.directions && p.directions.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSpeakPlace = (place: FamiliarPlace) => {
    playWaterDropSound();
    const text = `${place.name}. ${place.description}. ${place.directions ? `How to get here: ${place.directions}` : ''}`;
    speakText(text);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlace.name.trim()) return;

    playSuccessChime();
    onAddPlace({
      name: newPlace.name.trim(),
      description: newPlace.description.trim() || 'A comfortable and familiar room in your home.',
      directions: newPlace.directions.trim() || 'Step through the hallway.',
      photoUrl: newPlace.photoUrl.trim() || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
      enteredBy: 'user'
    });

    setNewPlace({
      name: '',
      description: '',
      directions: '',
      photoUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
    });
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl p-6 md:p-8 bg-gradient-to-br from-white/95 via-[#F2F6FC]/90 to-[#DCE5F2]/40 border border-white/95 shadow-xl backdrop-blur-md">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#83CFFF]/15 to-[#B9B5FF]/20 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-[#DCE5F2] text-[#293B59] text-xs font-bold uppercase tracking-wider mb-2 shadow-xs">
              <Compass className="w-3.5 h-3.5 text-[#647DAB]" />
              <span>Places Around Me</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-[#293B59] tracking-tight">
              Familiar Rooms & Locations
            </h1>
            <p className="text-[#647DAB] font-medium text-sm md:text-base mt-1">
              Photographs and gentle directions for every room in your home and neighborhood.
            </p>
          </div>

          <button
            onClick={() => {
              playWaterDropSound();
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl liquid-glass-chrome text-white font-bold text-xs shadow-md hover:shadow-lg transition-all active:scale-95 self-start md:self-center water-shimmer"
          >
            <Plus className="w-4 h-4 text-[#83CFFF]" />
            <span>Add a Room / Place</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="mt-5 relative z-10">
          <Search className="w-4 h-4 text-[#647DAB] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search rooms or places (e.g., Living Room, Kitchen, Garden)..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/90 border border-[#DCE5F2] text-[#293B59] placeholder-[#8999AE] text-sm focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] shadow-inner"
          />
        </div>
      </section>

      {/* Places Grid */}
      {filteredPlaces.length === 0 ? (
        <div className="p-10 text-center rounded-3xl bg-white/80 border border-[#DCE5F2] shadow-sm">
          <p className="text-[#293B59] font-bold text-base">No places found matching your search.</p>
          <p className="text-[#647DAB] text-sm mt-1">Try another search or tap "Add a Room / Place".</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlaces.map((place) => (
            <div
              key={place.id}
              className="group overflow-hidden rounded-3xl liquid-glass border border-white/90 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
            >
              {/* Photo */}
              <div className="relative h-48 w-full overflow-hidden bg-[#DCE5F2]/40">
                <img
                  src={place.photoUrl}
                  alt={place.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#293B59]/75 via-transparent to-black/20"></div>

                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <h3 className="font-extrabold text-xl drop-shadow-md text-white">{place.name}</h3>
                  </div>
                  <button
                    onClick={() => handleSpeakPlace(place)}
                    className="p-2 rounded-xl bg-white/90 hover:bg-white text-[#293B59] shadow-sm active:scale-90 transition-all backdrop-blur-sm border border-white"
                    title="Read place details aloud"
                  >
                    <Volume2 className="w-4 h-4 text-[#647DAB]" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4 bg-white/80">
                <div className="space-y-3">
                  <p className="text-sm text-[#293B59]/90 leading-relaxed font-medium">
                    {place.description}
                  </p>

                  {place.directions && (
                    <div className="p-3 rounded-2xl bg-[#F2F6FC] border border-[#DCE5F2] flex items-start gap-2.5">
                      <Navigation className="w-4 h-4 text-[#647DAB] shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#293B59]">
                          How to get here:
                        </span>
                        <p className="text-xs text-[#293B59]/80 font-medium mt-0.5">
                          {place.directions}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#DCE5F2] flex items-center justify-between text-xs text-[#647DAB]">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-[#647DAB]" />
                    <span>In your home</span>
                  </span>

                  <button
                    onClick={() => {
                      if (window.confirm(`Remove ${place.name} from familiar places?`)) {
                        playTapSound();
                        onDeletePlace(place.id);
                      }
                    }}
                    className="text-rose-600 hover:text-rose-700 font-bold inline-flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Place Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#293B59]/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg liquid-glass-elevated rounded-3xl p-6 md:p-8 shadow-2xl border border-white/95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE5F2]">
              <div>
                <h2 className="text-xl font-black text-[#293B59]">Add a Familiar Room or Place</h2>
                <p className="text-xs text-[#647DAB] mt-0.5">
                  Add photos and gentle orientation notes so you always know where you are.
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#293B59] mb-1">
                  Place / Room Name *
                </label>
                <input
                  type="text"
                  required
                  value={newPlace.name}
                  onChange={(e) => setNewPlace({ ...newPlace, name: e.target.value })}
                  placeholder="e.g. Master Bedroom, Living Room, Back Patio"
                  className="w-full px-4 py-3 rounded-xl border border-[#DCE5F2] bg-white/90 text-[#293B59] placeholder-[#8999AE] text-sm focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#293B59] mb-1">
                  Gentle Description
                </label>
                <textarea
                  rows={2}
                  value={newPlace.description}
                  onChange={(e) => setNewPlace({ ...newPlace, description: e.target.value })}
                  placeholder="e.g. Where your soft armchair sits by the window."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#DCE5F2] bg-white/90 text-[#293B59] placeholder-[#8999AE] text-sm focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#293B59] mb-1">
                  How to Get Here (Directions)
                </label>
                <input
                  type="text"
                  value={newPlace.directions}
                  onChange={(e) => setNewPlace({ ...newPlace, directions: e.target.value })}
                  placeholder="e.g. Turn right from the kitchen, straight down the hallway."
                  className="w-full px-4 py-3 rounded-xl border border-[#DCE5F2] bg-white/90 text-[#293B59] placeholder-[#8999AE] text-sm focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#293B59] mb-1">
                  Photo URL
                </label>
                <input
                  type="url"
                  value={newPlace.photoUrl}
                  onChange={(e) => setNewPlace({ ...newPlace, photoUrl: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#DCE5F2] bg-white/90 text-[#293B59] placeholder-[#8999AE] text-sm focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] outline-none"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl text-[#647DAB] text-sm font-semibold hover:bg-[#F2F6FC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl liquid-glass-chrome text-white text-sm font-bold shadow-md hover:shadow-lg active:scale-95 transition-all"
                >
                  Save Place
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

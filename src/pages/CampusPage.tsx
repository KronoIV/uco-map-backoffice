import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, InputAdornment, OutlinedInput, Paper, Switch, Table, TableBody,
  TableCell, TableHead, TableRow, TextField, Tooltip, Typography,
  MenuItem, Skeleton, Alert,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded';
import MeetingRoomRoundedIcon from '@mui/icons-material/MeetingRoomRounded';
import { useForm, Controller } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import TablePager from '../components/TablePager';
import { usePagination } from '../hooks/usePagination';
import { buildingService } from '../services/buildingService';
import { graphService } from '../services/graphService';
import { roomService } from '../services/roomService';
import { resolveApiError } from '../services/api';
import type { Building, Room } from '../types';
import { brand } from '../theme/brand';

/** Los edificios y sus puntos en el mapa se guardan juntos en el servidor: refrescar ambos. */
function invalidateBuildings(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['buildings'] });
  qc.invalidateQueries({ queryKey: ['nodes'] });
  qc.invalidateQueries({ queryKey: ['edges'] });
}

const coordRule = (max: number) => ({
  validate: (v: number) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n === 0) return 'Requerido: ubica el edificio';
    return Math.abs(n) <= max || 'Coordenada fuera de rango';
  },
});

// ─── Building Form Dialog ────────────────────────────────────────────────────

interface BuildingFormData {
  buildingId: string;
  label: string;
  color: string;
  category: string;
  lat: number;
  lng: number;
}

function BuildingFormDialog({ open, onClose, building }: { open: boolean; onClose: () => void; building?: Building | null }) {
  const qc = useQueryClient();
  const isEdit = !!building;
  const [mutError, setMutError] = useState<string | null>(null);

  const formValues = {
    buildingId: building?.buildingId ?? '',
    label: building?.label ?? '',
    color: building?.color ?? brand.green,
    category: building?.category ?? '',
    lat: building?.gps?.lat ?? 0,
    lng: building?.gps?.lng ?? 0,
  };

  const { control, handleSubmit, reset, formState: { errors } } = useForm<BuildingFormData>({
    defaultValues: formValues,
    values: formValues,
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Building>) => buildingService.create(data),
    onSuccess: () => { invalidateBuildings(qc); onClose(); reset(); },
    onError: (err) => setMutError(resolveApiError(err)),
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<Building>) => buildingService.update(building!.buildingId, data),
    onSuccess: () => { invalidateBuildings(qc); onClose(); },
    onError: (err) => setMutError(resolveApiError(err)),
  });

  const onSubmit = (data: BuildingFormData) => {
    const payload: Partial<Building> = {
      buildingId: data.buildingId.trim(),
      label: data.label,
      color: data.color,
      category: data.category,
      gps: { lat: Number(data.lat), lng: Number(data.lng) },
      active: building?.active ?? true,
    };
    if (isEdit) { updateMutation.mutate(payload); return; }
    createMutation.mutate(payload);
  };

  const pending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? `Editar edificio — ${building?.buildingId}` : 'Nuevo edificio'}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <Controller
            name="buildingId"
            control={control}
            rules={{ required: 'Requerido' }}
            render={({ field }) => (
              <TextField {...field} label="ID del edificio" fullWidth disabled={isEdit}
                error={!!errors.buildingId}
                helperText={errors.buildingId?.message ?? 'También es el ID de su punto en Mapa → Caminos'}
                placeholder="BIBLIOTECA, BLOQUE_A..." />
            )}
          />
          <Controller
            name="label"
            control={control}
            rules={{ required: 'Requerido' }}
            render={({ field }) => (
              <TextField {...field} label="Nombre" fullWidth error={!!errors.label} helperText={errors.label?.message} />
            )}
          />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="category"
              control={control}
              rules={{ required: 'Requerido' }}
              render={({ field }) => (
                <TextField {...field} label="Categoría" fullWidth placeholder="CO, EDC, Otros..."
                  error={!!errors.category} helperText={errors.category?.message ?? 'La misma de sus lugares'} />
              )}
            />
            <Controller
              name="color"
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Color (hex)" fullWidth placeholder="#D84315" />
              )}
            />
          </Box>
          <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Ubicación (GPS)
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: -1.5 }}>
            Es el punto del edificio en Mapa → Caminos: si lo arrastras allí, estas coordenadas se actualizan solas.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller name="lat" control={control} rules={coordRule(90)} render={({ field }) => (
              <TextField {...field} label="Latitud" type="number" fullWidth inputProps={{ step: 0.000001 }}
                error={!!errors.lat} helperText={errors.lat?.message} />
            )} />
            <Controller name="lng" control={control} rules={coordRule(180)} render={({ field }) => (
              <TextField {...field} label="Longitud" type="number" fullWidth inputProps={{ step: 0.000001 }}
                error={!!errors.lng} helperText={errors.lng?.message} />
            )} />
          </Box>
          {mutError && (
            <Alert severity="error" sx={{ borderRadius: 2 }}>{mutError}</Alert>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={pending}>Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit(onSubmit)} disabled={pending}>
          {pending ? 'Guardando...' : isEdit ? 'Actualizar' : 'Crear edificio'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Room Form Dialog ────────────────────────────────────────────────────────

interface RoomFormData {
  roomId: string;
  name: string;
  category: string;
  modelUrl: string;
  floor: string;
}

function RoomFormDialog({ open, onClose, room }: { open: boolean; onClose: () => void; room?: Room | null }) {
  const qc = useQueryClient();
  const isEdit = !!room;
  const [mutError, setMutError] = useState<string | null>(null);

  const { data: buildings = [], isLoading: loadingBuildings } = useQuery({
    queryKey: ['buildings'],
    queryFn: () => buildingService.getAll(),
    enabled: open,
  });

  const formValues = {
    roomId: room?.roomId ?? '',
    name: room?.name ?? '',
    category: room?.category ?? (buildings[0]?.category ?? ''),
    modelUrl: room?.modelUrl ?? '',
    floor: room?.floor != null ? String(room.floor) : '',
  };

  const { control, handleSubmit, reset, formState: { errors } } = useForm<RoomFormData>({
    defaultValues: formValues,
    values: formValues,
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Room>) => roomService.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rooms'] }); onClose(); reset(); },
    onError: (err) => setMutError(resolveApiError(err)),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Room> }) => roomService.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rooms'] }); onClose(); },
    onError: (err) => setMutError(resolveApiError(err)),
  });

  const onSubmit = (formData: RoomFormData) => {
    const payload: Partial<Room> = {
      roomId: isEdit ? room!.roomId : formData.roomId.trim(),
      name: formData.name.trim(),
      category: formData.category,
      stateId: room?.stateId,
      modelUrl: formData.modelUrl || undefined,
      arPosition: room?.arPosition ?? null,
      floor: formData.floor.trim() ? Number(formData.floor) : null,
      active: true,
    };
    if (isEdit) { updateMutation.mutate({ id: room!.roomId, data: payload }); }
    else { createMutation.mutate(payload); }
  };

  const pending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Editar lugar' : 'Nuevo lugar'}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="roomId"
              control={control}
              rules={{ required: 'Requerido' }}
              render={({ field }) => (
                <TextField {...field} label="ID del lugar" fullWidth disabled={isEdit}
                  error={!!errors.roomId} helperText={errors.roomId?.message}
                  placeholder="205, L2, EDC..." />
              )}
            />
            <Controller
              name="category"
              control={control}
              rules={{ required: 'Requerido' }}
              render={({ field }) => (
                <TextField {...field} label="Edificio" select fullWidth
                  disabled={loadingBuildings} error={!!errors.category} helperText={errors.category?.message}>
                  {buildings.map(b => (
                    <MenuItem key={b.buildingId} value={b.category}>{b.label}</MenuItem>
                  ))}
                </TextField>
              )}
            />
            <Controller
              name="floor"
              control={control}
              rules={{
                validate: v => !v.trim() || (Number.isInteger(Number(v)) && Number(v) >= -5 && Number(v) <= 60)
                  || 'Entero entre -5 y 60',
              }}
              render={({ field }) => (
                <TextField {...field} label="Piso" type="number" sx={{ width: 140, flexShrink: 0 }}
                  error={!!errors.floor} helperText={errors.floor?.message ?? 'Negativo = sótano'}
                  slotProps={{ htmlInput: { min: -5, max: 60, step: 1 } }} />
              )}
            />
          </Box>
          <Controller
            name="name"
            control={control}
            rules={{ required: 'Requerido' }}
            render={({ field }) => (
              <TextField {...field} label="Nombre del lugar" fullWidth
                error={!!errors.name} helperText={errors.name?.message}
                placeholder="Sala de sistemas, Biblioteca..." />
            )}
          />
          {mutError && (
            <Alert severity="error" sx={{ borderRadius: 2 }}>{mutError}</Alert>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={pending}>Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit(onSubmit)} disabled={pending}>
          {pending ? 'Guardando...' : isEdit ? 'Actualizar' : 'Crear lugar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Buildings Tab ───────────────────────────────────────────────────────────

function BuildingsTab() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editBuilding, setEditBuilding] = useState<Building | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Building | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: buildings, isLoading } = useQuery({
    queryKey: ['buildings'],
    queryFn: () => buildingService.getAll(),
    retry: false,
  });
  const { pageRows, pager } = usePagination(buildings ?? []);

  const { data: nodes = [] } = useQuery({
    queryKey: ['nodes'],
    queryFn: () => graphService.getNodes(),
    retry: false,
  });
  const mapPointOf = (b: Building) => {
    const id = b.nodeId || b.buildingId;
    return nodes.find(n => n.nodeId === id && n.nodeType === 'BUILDING' && n.active !== false);
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => buildingService.delete(id),
    onSuccess: () => { invalidateBuildings(qc); setDeleteConfirm(null); setDeleteError(null); },
    onError: (err) => setDeleteError(resolveApiError(err)),
  });

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Cada edificio es un punto «Edificio» en Mapa → Caminos: si creas uno allí aparece aquí, y al revés.
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={() => { setEditBuilding(null); setDialogOpen(true); }}
        >
          Nuevo edificio
        </Button>
      </Box>

      <Paper sx={{ borderRadius: '16px', border: `1px solid ${brand.border}`, boxShadow: '0 1px 3px rgba(30, 31, 28, 0.05)', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Categoría</TableCell>
              <TableCell>Color</TableCell>
              <TableCell>GPS</TableCell>
              <TableCell>En el mapa</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <TableCell key={j}><Skeleton variant="text" width="80%" /></TableCell>
                    ))}
                  </TableRow>
                ))
              : pageRows.map(b => (
                  <TableRow key={b.buildingId} hover>
                    <TableCell sx={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '0.75rem' }}>{b.buildingId}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{b.label}</TableCell>
                    <TableCell>
                      {b.category && <Chip label={b.category} size="small" sx={{ bgcolor: brand.bgMuted, color: brand.text2 }} />}
                    </TableCell>
                    <TableCell>
                      {b.color && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: b.color, border: '1px solid rgba(0,0,0,0.1)' }} />
                          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'text.secondary' }}>{b.color}</Typography>
                        </Box>
                      )}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'text.secondary' }}>
                      {b.gps ? `${b.gps.lat.toFixed(5)}, ${b.gps.lng.toFixed(5)}` : '—'}
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const point = mapPointOf(b);
                        return point ? (
                          <Tooltip title="Abrir su punto en Mapa → Caminos">
                            <Chip
                              label={point.nodeId} size="small" clickable
                              onClick={() => navigate(`/map?node=${encodeURIComponent(point.nodeId)}`)}
                              sx={{ bgcolor: brand.green50, color: brand.greenStrong, fontFamily: 'monospace' }}
                            />
                          </Tooltip>
                        ) : (
                          <Tooltip title="No tiene punto en el mapa: la app no puede trazar la ruta hasta aquí">
                            <Chip label="Sin ubicar" size="small" sx={{ bgcolor: brand.orange50, color: brand.orangeInk }} />
                          </Tooltip>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={b.active ? 'Activo' : 'Inactivo'} size="small"
                        sx={{ bgcolor: b.active ? brand.green50 : brand.dangerBg, color: b.active ? brand.greenStrong : brand.danger }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => { setEditBuilding(b); setDialogOpen(true); }} sx={{ color: 'text.secondary' }}>
                            <EditRoundedIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar">
                          <IconButton size="small" onClick={() => setDeleteConfirm(b)} sx={{ color: brand.danger }}>
                            <DeleteRoundedIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
        <TablePager {...pager} />
      </Paper>

      <BuildingFormDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditBuilding(null); }}
        building={editBuilding}
      />

      <Dialog open={!!deleteConfirm} onClose={() => { setDeleteConfirm(null); setDeleteError(null); }} maxWidth="xs" fullWidth>
        <DialogTitle>Eliminar edificio</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            ¿Estás seguro de que deseas eliminar permanentemente{' '}
            <strong>{deleteConfirm?.label}</strong> ({deleteConfirm?.buildingId})?
          </Typography>
          <Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 1 }}>
            Esta acción no se puede deshacer. Su punto también sale del mapa y la app deja de trazar rutas hasta él.
          </Typography>
          {deleteError && <Alert severity="error" sx={{ mt: 1.5, borderRadius: 2 }}>{deleteError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => { setDeleteConfirm(null); setDeleteError(null); }}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={() => deleteMutation.mutate(deleteConfirm!.buildingId)}
            disabled={deleteMutation.isPending}
            color="error"
          >
            {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// ─── Rooms Tab ───────────────────────────────────────────────────────────────

function RoomsTab() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRoom, setEditRoom] = useState<Room | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Room | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data: rooms, isLoading } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomService.getAll(),
    retry: false,
  });

  const { data: buildings = [] } = useQuery({
    queryKey: ['buildings'],
    queryFn: () => buildingService.getAll(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => roomService.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rooms'] }); setDeleteConfirm(null); setDeleteError(null); },
    onError: (err) => setDeleteError(resolveApiError(err)),
  });

  const toggleMutation = useMutation({
    mutationFn: (room: Room) => roomService.update(room.roomId, { ...room, active: !room.active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rooms'] }),
  });

  const filtered = (rooms ?? []).filter(r => {
    const q = search.toLowerCase();
    const matchSearch = !q || r.roomId.toLowerCase().includes(q) || r.name.toLowerCase().includes(q);
    const matchCategory = !categoryFilter || r.category === categoryFilter;
    return matchSearch && matchCategory;
  });
  const { pageRows, pager } = usePagination(filtered, `${search}|${categoryFilter}`);

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <OutlinedInput
            size="small"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por ID o nombre..."
            startAdornment={
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              </InputAdornment>
            }
            sx={{ width: 260 }}
          />
          <TextField
            select
            size="small"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            sx={{ minWidth: 160, '& .MuiOutlinedInput-root': { borderRadius: '100px' } }}
            slotProps={{ select: { displayEmpty: true } }}
          >
            <MenuItem value="">Todos los edificios</MenuItem>
            {buildings.map(b => (
              <MenuItem key={b.buildingId} value={b.category}>{b.label}</MenuItem>
            ))}
          </TextField>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={() => { setEditRoom(null); setDialogOpen(true); }}
        >
          Nuevo lugar
        </Button>
      </Box>

      <Paper sx={{ borderRadius: '16px', border: `1px solid ${brand.border}`, boxShadow: '0 1px 3px rgba(30, 31, 28, 0.05)', overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Edificio</TableCell>
              <TableCell>Piso</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton variant="text" width="80%" /></TableCell>
                    ))}
                  </TableRow>
                ))
              : pageRows.map(room => (
                  <TableRow key={room.roomId} hover>
                    <TableCell sx={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '0.75rem' }}>{room.roomId}</TableCell>
                    <TableCell>{room.name}</TableCell>
                    <TableCell>
                      <Chip
                        label={buildings.find(b => b.category === room.category)?.label ?? room.category}
                        size="small"
                        sx={{ bgcolor: brand.bgMuted, color: brand.text2 }}
                      />
                    </TableCell>
                    <TableCell sx={{ color: room.floor == null ? 'text.disabled' : undefined }}>
                      {room.floor ?? '—'}
                    </TableCell>
                    <TableCell>
                      <Tooltip title={room.active ? 'Desactivar' : 'Activar'}>
                        <Switch
                          size="small"
                          checked={room.active}
                          disabled={toggleMutation.isPending}
                          onChange={() => toggleMutation.mutate(room)}
                          sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': { color: brand.green },
                            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: brand.green },
                          }}
                        />
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => { setEditRoom(room); setDialogOpen(true); }} sx={{ color: 'text.secondary' }}>
                            <EditRoundedIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar">
                          <IconButton size="small" onClick={() => setDeleteConfirm(room)} sx={{ color: brand.danger }}>
                            <DeleteRoundedIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
        {!isLoading && filtered.length === 0 && (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography color="text.secondary" variant="body2">No se encontraron lugares con los filtros aplicados.</Typography>
          </Box>
        )}
        <TablePager {...pager} />
      </Paper>

      <RoomFormDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRoom(null); }}
        room={editRoom}
      />

      <Dialog open={!!deleteConfirm} onClose={() => { setDeleteConfirm(null); setDeleteError(null); }} maxWidth="xs" fullWidth>
        <DialogTitle>Eliminar lugar</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            ¿Estás seguro de que deseas eliminar permanentemente{' '}
            <strong>{deleteConfirm?.name}</strong> ({deleteConfirm?.roomId})?
          </Typography>
          <Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 1 }}>
            Esta acción no se puede deshacer. El lugar será eliminado de la base de datos
            y dejará de estar disponible en la aplicación.
          </Typography>
          {deleteError && <Alert severity="error" sx={{ mt: 1.5, borderRadius: 2 }}>{deleteError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => { setDeleteConfirm(null); setDeleteError(null); }}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={() => deleteMutation.mutate(deleteConfirm!.roomId)}
            disabled={deleteMutation.isPending}
            color="error"
          >
            {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function CampusPage() {
  const [tab, setTab] = useState(0);

  return (
    <Box>
      <PageHeader
        title="Campus"
        subtitle="Gestión de edificios y lugares del campus UCO"
      />

      <Box
        sx={{
          display: 'flex',
          gap: 1.5,
          mb: 3,
          p: 0.75,
          bgcolor: brand.bgMuted,
          borderRadius: '14px',
          width: 'fit-content',
        }}
      >
        {[
          { label: 'Edificios', icon: <ApartmentRoundedIcon sx={{ fontSize: 18 }} /> },
          { label: 'Lugares', icon: <MeetingRoomRoundedIcon sx={{ fontSize: 18 }} /> },
        ].map((item, i) => (
          <Box
            key={item.label}
            onClick={() => setTab(i)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 2.5,
              py: 1,
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.875rem',
              transition: 'all 0.18s ease',
              bgcolor: tab === i ? '#fff' : 'transparent',
              color: tab === i ? brand.greenStrong : 'text.secondary',
              boxShadow: tab === i ? `0 1px 6px rgba(0,0,0,0.10), inset 0 -3px 0 ${brand.yellow}` : 'none',
              userSelect: 'none',
              '&:hover': {
                color: 'text.primary',
                bgcolor: tab === i ? '#fff' : 'rgba(0,0,0,0.04)',
              },
            }}
          >
            <Box sx={{ color: tab === i ? brand.green : 'inherit', display: 'flex' }}>
              {item.icon}
            </Box>
            {item.label}
          </Box>
        ))}
      </Box>

      {tab === 0 && <BuildingsTab />}
      {tab === 1 && <RoomsTab />}
    </Box>
  );
}

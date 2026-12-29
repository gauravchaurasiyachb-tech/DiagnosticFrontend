import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  CircularProgress,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import { useToast } from '../../../../shared/hooks/useToast';
import { readApiError } from '../../../../shared/services/apiError';
import type { LabOrder } from '../../types/lab.types';
import VerifiedIcon from '@mui/icons-material/Verified';
import CancelIcon from '@mui/icons-material/Cancel';

type ApiError = {
  response?: {
    data?: {
      message?: string;
    };
  };
};

export default function ApprovalQueue() {
  const [selectedOrder, setSelectedOrder] = useState<LabOrder | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [approvalComments, setApprovalComments] = useState('');
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery<LabOrder[]>({
    queryKey: ['labOrders', 'pending', 'approval'],
    queryFn: () => labOrderService.pendingApproval(),
    staleTime: 60 * 1000,
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, approved, comments }: { id: number; approved: boolean; comments: string }) =>
      labOrderService.setApproval(id, { approved, comments }),
    onSuccess: (_, variables) => {
      showToast(variables.approved ? 'Report approved successfully' : 'Report sent back for review', 'success');
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
      setApprovalComments('');
      setOpenDialog(false);
      setSelectedOrder(null);
    },
    onError: (err: ApiError) => {
      showToast(readApiError(err, 'Approval action failed'), 'error');
    },
  });

  const getStatusChip = (status: LabOrder['status']) => {
    const colors: Record<LabOrder['status'], 'success' | 'warning' | 'info' | 'error' | 'default'> = {
      REGISTERED: 'default',
      COLLECTED: 'info',
      PROCESSING: 'warning',
      VALIDATED: 'success',
      APPROVED: 'success',
      RELEASED: 'success',
      CANCELLED: 'error',
    };

    return <Chip label={status} color={colors[status]} size="small" />;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <VerifiedIcon sx={{ color: '#2f80ff' }} /> Report Approval Queue
      </Typography>

      <Card>
        <CardContent>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Order #</TableCell>
                  <TableCell>Patient</TableCell>
                  <TableCell>Tests</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={6} align="center"><CircularProgress size={24} /></TableCell>
                  </TableRow>
                )}
                {!isLoading && orders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography color="text.secondary">No reports pending approval</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>{order.orderNumber}</TableCell>
                    <TableCell>{order.patientName}</TableCell>
                    <TableCell>{order.tests.length}</TableCell>
                    <TableCell>{order.priority}</TableCell>
                    <TableCell>{getStatusChip(order.status)}</TableCell>
                    <TableCell>
                      <Button
                        variant="contained"
                        size="small"
                        onClick={() => {
                          setSelectedOrder(order);
                          setApprovalComments('');
                          setOpenDialog(true);
                        }}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Review Report</DialogTitle>
        <DialogContent>
          <Typography variant="body2" gutterBottom>
            Order: <strong>{selectedOrder?.orderNumber}</strong> — {selectedOrder?.patientName}
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            {selectedOrder?.tests.map((test) => test.testName).join(', ')}
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Comments"
            placeholder="Add approval or rejection comments..."
            sx={{ mt: 2 }}
            value={approvalComments}
            onChange={(event) => setApprovalComments(event.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              color="error"
              startIcon={<CancelIcon />}
              onClick={() => {
                if (!selectedOrder) {
                  return;
                }
                approveMutation.mutate({ id: selectedOrder.id, approved: false, comments: approvalComments });
              }}
              disabled={approveMutation.isPending || !selectedOrder}
            >
              Send Back
            </Button>
            <Button
              variant="contained"
              startIcon={<VerifiedIcon />}
              onClick={() => {
                if (!selectedOrder) {
                  return;
                }
                approveMutation.mutate({ id: selectedOrder.id, approved: true, comments: approvalComments });
              }}
              disabled={approveMutation.isPending || !selectedOrder}
            >
              Approve & Release
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

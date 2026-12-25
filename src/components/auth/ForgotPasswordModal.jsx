import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../ui/form';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useToast } from '../../hooks/use-toast'
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { resendPasswordResetOtp } from '../../features/auth/authThunks';

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
});

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (values) => {
    setIsLoading(true);
    try {
      await dispatch(resendPasswordResetOtp({ email: values.email })).unwrap();
      toast({
        title: 'OTP Sent',
        description: 'A verification code has been sent to your email',
      });
      onClose();
      setTimeout(() => {
        navigate(`/otp-verification?type=reset-password&email=${encodeURIComponent(values.email)}`);
      });
    } catch (err) {
      toast({
        title: 'Email Not Found',
        description: err?.message || 'No account found with this email address',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="border border-border bg-card bg-card border border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center mb-2">
            Forgot Password
          </DialogTitle>
          <p className="text-foreground/80 text-center text-sm">
            Enter your email address and we'll send you a verification code
          </p>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="your@email.com"
                      type="email"
                      className="bg-muted border-border text-foreground focus:border-neon-purple focus:ring-1 focus:ring-neon-purple transition-all"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1 bg-muted border-border text-foreground hover:bg-muted"
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-ember-500 hover:bg-ember-600 text-white"
                disabled={isLoading}
              >
                {isLoading ? 'Sending...' : 'Send OTP'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ForgotPasswordModal;

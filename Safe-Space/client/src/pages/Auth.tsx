import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin, useRegister } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Mic, Loader2, AlertCircle } from "lucide-react";
import { insertUserSchema } from "@shared/schema";
import { motion } from "framer-motion";
import { Alert, AlertDescription } from "@/components/ui/alert";

const formSchema = insertUserSchema;

export default function AuthPage({ isRegister = false }: { isRegister?: boolean }) {
  const [, setLocation] = useLocation();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      if (isRegister) {
        await registerMutation.mutateAsync(values);
        setLocation("/dashboard");
      } else {
        await loginMutation.mutateAsync(values);
        setLocation("/dashboard");
      }
    } catch (error) {
      // Error handled by mutation state
    }
  };

  const isLoading = loginMutation.isPending || registerMutation.isPending;
  const error = isRegister ? registerMutation.error : loginMutation.error;

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <Card className="border-white/10 bg-secondary/30 backdrop-blur-md shadow-2xl">
          <CardHeader className="space-y-2 text-center pb-8 pt-10">
            <div className="mx-auto w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 text-primary">
              <Mic className="w-6 h-6" />
            </div>
            <CardTitle className="text-2xl font-display font-bold">
              {isRegister ? "Create Account" : "Welcome Back"}
            </CardTitle>
            <CardDescription>
              {isRegister 
                ? "Join Safe Space to start chatting securely." 
                : "Enter your credentials to access your rooms."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-6 border-red-900/50 bg-red-900/20 text-red-200">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error.message}</AlertDescription>
              </Alert>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="johndoe" 
                          {...field} 
                          className="bg-background/50 border-white/10 focus:border-primary/50"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="••••••••" 
                          {...field} 
                          className="bg-background/50 border-white/10 focus:border-primary/50"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button 
                  type="submit" 
                  className="w-full h-11 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isRegister ? "Create Account" : "Sign In"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center pb-8">
            <p className="text-sm text-muted-foreground">
              {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
              <Button 
                variant="link" 
                className="p-0 h-auto font-semibold text-primary hover:text-primary/80"
                onClick={() => setLocation(isRegister ? "/login" : "/register")}
              >
                {isRegister ? "Sign in" : "Sign up"}
              </Button>
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}

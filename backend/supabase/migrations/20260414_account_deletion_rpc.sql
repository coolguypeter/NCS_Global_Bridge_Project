-- Migration: Add Account Deletion RPC
-- Description: Allows users to delete their own account from auth.users via a SECURITY DEFINER function.

CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void AS $$
BEGIN
    -- Delete the user from auth.users. 
    -- This will trigger the ON DELETE CASCADE on public.profiles.
    -- SECURITY DEFINER ensures this runs with elevated privileges to modify auth.users.
    DELETE FROM auth.users WHERE id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant access to authenticated users
GRANT EXECUTE ON FUNCTION public.delete_user_account() TO authenticated;

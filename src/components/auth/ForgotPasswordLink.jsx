import React from 'react';

export default function ForgotPasswordLink({ onClick }) {
  return (
    <button type="button" className="btn btn-link p-0" onClick={onClick}>
      Forgot Password?
    </button>
  );
}

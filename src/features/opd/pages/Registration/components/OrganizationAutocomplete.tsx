import { useState } from 'react';
import { Autocomplete, CircularProgress, TextField } from '@mui/material';
import { useOrganizationSearch } from '../../../hooks/useOrganizationSearch';
import type { OrganizationResponse } from '../../../types/registration.types';

interface OrganizationAutocompleteProps {
  value: OrganizationResponse | null;
  onChange: (organization: OrganizationResponse | null) => void;
  isTpaOnly?: boolean;
  error?: boolean;
  helperText?: string;
}

export default function OrganizationAutocomplete({
  value,
  onChange,
  isTpaOnly,
  error,
  helperText,
}: OrganizationAutocompleteProps) {
  const [inputValue, setInputValue] = useState('');
  const { data, isFetching } = useOrganizationSearch(inputValue, isTpaOnly);
  const options = data?.content ?? [];

  return (
    <Autocomplete
      value={value}
      onChange={(_event, newValue) => onChange(newValue)}
      inputValue={inputValue}
      onInputChange={(_event, newInputValue) => setInputValue(newInputValue)}
      options={options}
      getOptionLabel={(option) => option.name}
      isOptionEqualToValue={(option, val) => option.id === val.id}
      loading={isFetching}
      renderInput={(params) => (
        <TextField
          {...params}
          fullWidth
          label="Organization / Empanelment"
          error={error}
          helperText={helperText}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {isFetching ? <CircularProgress color="inherit" size={16} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}

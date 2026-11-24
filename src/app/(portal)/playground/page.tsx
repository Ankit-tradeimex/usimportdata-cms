import PlaygroundForm from './PlaygroundForm';

export default function Playground() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold text-slate-900">Form playground</h1>
      <p className="mt-1 text-sm text-slate-500">
        A temporary page to test the list field. Delete it afterwards.
      </p>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <PlaygroundForm />
      </div>
    </div>
  );
}

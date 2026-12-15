function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">

      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} />
      </div>

      <p className="text-sm text-gray-500 mt-4">
        {title}
      </p>

      <h2 className="text-2xl font-bold text-gray-800 mt-1">
        {value}
      </h2>

      <p className="text-xs text-gray-400 mt-2">
        {description}
      </p>

    </div>
  );
}

export default StatCard;

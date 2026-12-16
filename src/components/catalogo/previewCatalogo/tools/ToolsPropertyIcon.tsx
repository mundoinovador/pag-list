import type { ReactNode } from "react";

export default function ToolsPropertyIcon({
  setPropertyRight,
  toolSelect,
  imageSource,
  altImage,
  titleAction,
}: {
  setPropertyRight: ({}) => void;
  toolSelect: (valor: string) => void;
  imageSource: string;
  altImage: string;
  titleAction: string;
}): ReactNode {
  return (
    <div className="w-14">
      <img
        onClick={() => {
          setPropertyRight({
            display: "flex",
          });

          toolSelect(titleAction);
        }}
        src={imageSource}
        alt={altImage}
        className="w-14 shadow-lg rounded-[50%] transition-transform duration-200 hover:scale-[1.2] cursor-pointer"
        title={titleAction}
      />
    </div>
  );
}

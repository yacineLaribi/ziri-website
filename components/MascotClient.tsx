"use client";

import { Mascot } from "page-mascot";

export default function MascotClient() {
  return (
        <div className="fixed bottom-[-15] md:bottom-[-48] right-5 md:right-24 z-[9999] md:w-[100px] bg-transparent scale-90 md:scale-150 origin-bottom-right">         
            <Mascot
                directions="/mascots/ziri-mascot-directions.png"
                reactions="/mascots/ziri-mascot-reactions.png"
            />
        </div>
  );
}